import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { pesanError } from '../../lib/errors'
import {
  formatRupiah,
  formatTanggal,
  formatWaktu,
  hariIniWita,
} from '../../lib/format'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import {
  hitungIndikatifPerkiraanTunai,
  kelasSelisih,
  muatDaftarPengeluaran,
  muatTutupKasHari,
  pesanGalatKas,
  selisihLaciCocok,
  simpanTutupKas,
  TOLERANSI_SELISIH_LACI,
  validasiTutupKas,
  type FormTutupKas,
  type TutupKasRow,
} from '../../lib/kas-operasional'
import {
  muatRincianMetodeBayar,
  type RincianMetodeBayar,
} from '../../lib/ringkasan'
import type { Database } from '../../types/database'

type Outlet = Database['public']['Tables']['outlet']['Row']

type Props = {
  isPemilik: boolean
  outletKasir: string | null
  outlet: Outlet[]
}

function formKosong(outletId: string, tanggal: string): FormTutupKas {
  return {
    tanggal,
    outletId,
    tunaiDihitung: '',
    catatan: '',
  }
}

const METODE_KARTU: {
  key: keyof RincianMetodeBayar
  title: string
  sub: string
}[] = [
  { key: 'tunai', title: 'Tunai (Laci)', sub: 'Dari transaksi tunai' },
  { key: 'qris', title: 'QRIS', sub: 'Pembayaran QR' },
  { key: 'transfer', title: 'Transfer Bank', sub: 'Transfer masuk' },
  { key: 'kartu', title: 'Kartu', sub: 'Debit / kredit' },
]

export function TutupKasTab({ isPemilik, outletKasir, outlet }: Props) {
  const today = hariIniWita()
  const [outletPilih, setOutletPilih] = useState(
    () => outletKasir ?? outlet[0]?.id ?? '',
  )
  const [tanggal, setTanggal] = useState(today)

  const outletAktif = outletKasir ?? outletPilih

  const loaderTutup = useCallback(
    () =>
      outletAktif ? muatTutupKasHari(outletAktif, tanggal) : Promise.resolve(null),
    [outletAktif, tanggal],
  )
  const {
    data: tutupSimpan,
    loading: loadingTutup,
    error: errorTutup,
    reload: reloadTutup,
  } = useAsyncData(loaderTutup, null as TutupKasRow | null)

  const loaderIndikatif = useCallback(
    () =>
      outletAktif
        ? hitungIndikatifPerkiraanTunai(outletAktif, tanggal)
        : Promise.resolve({ tunaiTransaksi: 0, pengeluaran: 0, indikatif: 0 }),
    [outletAktif, tanggal],
  )
  const { data: indikatif, loading: loadingIndikatif } = useAsyncData(
    loaderIndikatif,
    { tunaiTransaksi: 0, pengeluaran: 0, indikatif: 0 },
  )

  const loaderMetode = useCallback(
    () =>
      outletAktif
        ? muatRincianMetodeBayar({
            tanggalDari: tanggal,
            tanggalSampai: tanggal,
            outletId: outletAktif,
          })
        : Promise.resolve({
            tunai: { jumlah: 0, nominal: 0 },
            qris: { jumlah: 0, nominal: 0 },
            transfer: { jumlah: 0, nominal: 0 },
            kartu: { jumlah: 0, nominal: 0 },
          }),
    [outletAktif, tanggal],
  )
  const { data: metode, loading: loadingMetode } = useAsyncData(loaderMetode, {
    tunai: { jumlah: 0, nominal: 0 },
    qris: { jumlah: 0, nominal: 0 },
    transfer: { jumlah: 0, nominal: 0 },
    kartu: { jumlah: 0, nominal: 0 },
  })

  const loaderPengeluaran = useCallback(
    () =>
      outletAktif
        ? muatDaftarPengeluaran({
            tanggalDari: tanggal,
            tanggalSampai: tanggal,
            outletId: outletAktif,
          })
        : Promise.resolve([]),
    [outletAktif, tanggal],
  )
  const { data: pengeluaranHari, reload: reloadPengeluaran } = useAsyncData(
    loaderPengeluaran,
    [],
  )

  const [form, setForm] = useState(() => formKosong(outletAktif, tanggal))
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [sukses, setSukses] = useState<TutupKasRow | null>(null)

  useEffect(() => {
    setForm(formKosong(outletAktif, tanggal))
    setFormError(null)
    setSukses(null)
  }, [outletAktif, tanggal])

  const sudahTutup = Boolean(tutupSimpan)
  const perkiraanTunai = tutupSimpan?.perkiraan_tunai ?? indikatif.indikatif

  const selisihPratinjau = useMemo(() => {
    const tunai = Number(form.tunaiDihitung.replace(/\s/g, ''))
    if (!Number.isFinite(tunai) || form.tunaiDihitung.trim() === '') return null
    return Math.round(tunai) - perkiraanTunai
  }, [form.tunaiDihitung, perkiraanTunai])

  async function simpan(e: FormEvent) {
    e.preventDefault()
    const payload: FormTutupKas = {
      ...form,
      tanggal,
      outletId: outletPilih,
    }
    const validasi = validasiTutupKas(payload, isPemilik, {
      perkiraanTunai,
    })
    if (validasi) {
      setFormError(validasi)
      return
    }
    if (!outletAktif) {
      setFormError('Pilih cabang terlebih dahulu.')
      return
    }
    if (sudahTutup) {
      setFormError('Hari ini sudah ditutup. Satu tutup kas per cabang per hari.')
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      const row = await simpanTutupKas(payload, outletKasir)
      setSukses(row)
      await reloadTutup()
    } catch (err) {
      setFormError(pesanGalatKas(err))
    } finally {
      setSaving(false)
    }
  }

  const tampilan = tutupSimpan ?? sukses
  const loading = loadingTutup || loadingIndikatif || loadingMetode

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-neutral-200 bg-white p-4">
        {isPemilik ? (
          <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-sm">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              Cabang
            </span>
            <select
              value={outletPilih}
              onChange={(e) => setOutletPilih(e.target.value)}
              className="rounded-lg border border-neutral-300 px-3 py-2"
            >
              <option value="">Pilih cabang</option>
              {outlet.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nama}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="text-sm text-neutral-600">
            Cabang:{' '}
            <strong>
              {outlet.find((o) => o.id === outletKasir)?.nama ?? '—'}
            </strong>
          </p>
        )}
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
            Tanggal
          </span>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="rounded-lg border border-neutral-300 px-3 py-2"
          />
        </label>
        <button
          type="button"
          onClick={() => {
            void reloadTutup()
            void reloadPengeluaran()
          }}
          className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium"
        >
          Muat ulang
        </button>
      </div>

      {errorTutup ? <Alert tone="error">{pesanError(errorTutup)}</Alert> : null}

      {!outletAktif ? (
        <Alert tone="info">Pilih cabang untuk melihat ringkasan tutup kas.</Alert>
      ) : loading ? (
        <p className="text-sm text-neutral-500">Memuat data kas…</p>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
          <div className="space-y-6">
            <section>
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                Rincian per metode bayar
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {METODE_KARTU.map((m) => {
                  const r = metode[m.key]
                  return (
                    <div
                      key={m.key}
                      className="rounded-xl border border-neutral-200 bg-white p-4"
                    >
                      <p className="text-sm font-semibold text-neutral-900">
                        {m.title}
                      </p>
                      <p className="text-xs text-neutral-500">{m.sub}</p>
                      <p className="mt-2 text-xl font-bold tabular-nums text-neutral-900">
                        {formatRupiah(r.nominal)}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {r.jumlah} transaksi
                      </p>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-neutral-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-neutral-900">
                  Pengeluaran kas hari ini
                </h3>
                <Link
                  to="/pengeluaran"
                  className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-neutral-50"
                >
                  + Catat Keluar
                </Link>
              </div>
              <ul className="mt-3 divide-y divide-neutral-100">
                {pengeluaranHari.length === 0 ? (
                  <li className="py-4 text-sm text-neutral-500">
                    Belum ada pengeluaran tercatat hari ini.
                  </li>
                ) : (
                  pengeluaranHari.map((row) => (
                    <li
                      key={row.id}
                      className="flex items-start justify-between gap-3 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-neutral-900">
                          {row.kategori}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {row.pencatat?.nama ?? '—'}
                          {row.catatan ? ` · ${row.catatan}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 font-semibold tabular-nums text-red-700">
                        −{formatRupiah(row.nominal)}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </section>
          </div>

          <div className="space-y-4">
            {tampilan ? (
              <TampilanTerkunci row={tampilan} />
            ) : (
              <form onSubmit={simpan} className="space-y-4">
                <div className="rounded-2xl bg-[#171717] p-5 text-white">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    Perkiraan tunai di laci
                  </p>
                  <p className="mt-2 text-3xl font-bold tabular-nums">
                    {formatRupiah(perkiraanTunai)}
                  </p>
                  <p className="mt-2 text-xs text-neutral-400">
                    Tunai {formatRupiah(indikatif.tunaiTransaksi)} − Keluar{' '}
                    {formatRupiah(indikatif.pengeluaran)}
                  </p>
                </div>

                {formError ? <Alert tone="error">{formError}</Alert> : null}

                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                    Uang tunai dihitung (Rp)
                  </span>
                  <input
                    inputMode="numeric"
                    required
                    value={form.tunaiDihitung}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, tunaiDihitung: e.target.value }))
                    }
                    className="rounded-xl border border-neutral-300 px-4 py-3 text-xl font-semibold tabular-nums"
                    placeholder="Contoh: 500000"
                  />
                </label>

                {selisihPratinjau !== null ? (
                  <div
                    className={`rounded-2xl border p-4 ${kelasSelisih(selisihPratinjau)}`}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                      Selisih laci
                    </p>
                    <p className="mt-1 text-2xl font-bold tabular-nums">
                      {formatRupiah(selisihPratinjau)}
                    </p>
                    <p className="mt-1 text-xs opacity-80">
                      Toleransi ≤ {formatRupiah(TOLERANSI_SELISIH_LACI)} ·{' '}
                      {selisihLaciCocok(selisihPratinjau) ? 'COCOK' : 'Perlu catatan'}
                    </p>
                  </div>
                ) : null}

                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                    Catatan (wajib jika ada selisih)
                  </span>
                  <textarea
                    rows={3}
                    value={form.catatan}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, catatan: e.target.value }))
                    }
                    className="rounded-xl border border-neutral-300 px-3 py-2"
                    placeholder="Jelaskan selisih jika di luar toleransi"
                  />
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-[#171717] py-3.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? 'Menyimpan…' : 'Simpan Tutup Kas Hari Ini'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function TampilanTerkunci({ row }: { row: TutupKasRow }) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#171717] p-5 text-white">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
          Perkiraan tunai di laci
        </p>
        <p className="mt-2 text-3xl font-bold tabular-nums">
          {formatRupiah(row.perkiraan_tunai)}
        </p>
      </div>
      <section
        className={`rounded-2xl border p-5 ${kelasSelisih(row.selisih)}`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
          Selisih laci
        </p>
        <p className="mt-1 text-3xl font-bold tabular-nums">
          {formatRupiah(row.selisih)}
        </p>
        <p className="mt-2 text-sm font-semibold uppercase">
          {selisihLaciCocok(row.selisih) ? 'Cocok' : 'Ada selisih'}
        </p>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="opacity-80">Tunai dihitung</dt>
            <dd className="font-semibold tabular-nums">
              {formatRupiah(row.tunai_dihitung)}
            </dd>
          </div>
          <div className="text-xs opacity-70">
            Ditutup {formatWaktu(row.ditutup_pada)} ·{' '}
            {formatTanggal(row.tanggal)}
          </div>
        </dl>
        {row.catatan ? (
          <p className="mt-3 text-sm opacity-90">{row.catatan}</p>
        ) : null}
      </section>
    </div>
  )
}
