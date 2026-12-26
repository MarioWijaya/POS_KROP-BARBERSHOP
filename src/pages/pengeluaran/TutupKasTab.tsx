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
  muatTutupKasHari,
  pesanGalatKas,
  simpanTutupKas,
  validasiTutupKas,
  type FormTutupKas,
  type TutupKasRow,
} from '../../lib/kas-operasional'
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

  const selisihPratinjau = useMemo(() => {
    const tunai = Number(form.tunaiDihitung.replace(/\s/g, ''))
    if (!Number.isFinite(tunai) || form.tunaiDihitung.trim() === '') return null
    const base = tutupSimpan?.perkiraan_tunai ?? indikatif.indikatif
    return Math.round(tunai) - base
  }, [form.tunaiDihitung, indikatif.indikatif, tutupSimpan?.perkiraan_tunai])

  async function simpan(e: FormEvent) {
    e.preventDefault()
    const payload: FormTutupKas = {
      ...form,
      tanggal,
      outletId: outletPilih,
    }
    const validasi = validasiTutupKas(payload, isPemilik)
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

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3">
        {isPemilik ? (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-700">Cabang</span>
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
          <p className="text-sm text-neutral-600 sm:col-span-2">
            Cabang:{' '}
            <strong>
              {outlet.find((o) => o.id === outletKasir)?.nama ?? '—'}
            </strong>
          </p>
        )}
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Tanggal tutup</span>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="rounded-lg border border-neutral-300 px-3 py-2"
          />
        </label>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => void reloadTutup()}
            className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium"
          >
            Muat ulang
          </button>
        </div>
      </div>

      {errorTutup ? <Alert tone="error">{pesanError(errorTutup)}</Alert> : null}

      {!outletAktif ? (
        <Alert tone="info">Pilih cabang untuk melihat ringkasan tutup kas.</Alert>
      ) : loadingTutup || loadingIndikatif ? (
        <p className="text-sm text-neutral-500">Memuat data kas…</p>
      ) : (
        <>
          <section className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm">
            <h3 className="mb-2 font-semibold text-neutral-900">
              Ringkasan indikatif (sebelum tutup)
            </h3>
            <dl className="grid gap-1 sm:grid-cols-3">
              <div>
                <dt className="text-neutral-500">Tunai dari transaksi</dt>
                <dd className="font-medium tabular-nums">
                  {formatRupiah(indikatif.tunaiTransaksi)}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Pengeluaran hari itu</dt>
                <dd className="font-medium tabular-nums">
                  {formatRupiah(indikatif.pengeluaran)}
                </dd>
              </div>
              <div>
                <dt className="text-neutral-500">Perkiraan tunai di laci</dt>
                <dd className="font-medium tabular-nums">
                  {formatRupiah(indikatif.indikatif)}
                  <span className="ml-1 text-xs font-normal text-neutral-500">
                    (bisa berbeda dari server)
                  </span>
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-neutral-500">
              Saat simpan,{' '}
              <code className="rounded bg-white px-1">perkiraan_tunai</code> dan{' '}
              <code className="rounded bg-white px-1">selisih</code> dihitung
              database. Selisih ditampilkan besar bila tidak nol (PRD).
            </p>
            <Link
              to={`/riwayat?outletId=${outletAktif}&tanggalDari=${tanggal}&tanggalSampai=${tanggal}`}
              className="mt-2 inline-block text-sm font-medium text-neutral-800 underline"
            >
              Lihat transaksi hari ini →
            </Link>
          </section>

          {tampilan ? (
            <section
              className={`rounded-xl border p-5 ${kelasSelisih(tampilan.selisih)}`}
            >
              <h3 className="mb-3 text-base font-semibold">
                Tutup kas — {formatTanggal(tampilan.tanggal)}
              </h3>
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="opacity-80">Perkiraan (server)</dt>
                  <dd className="text-lg font-semibold tabular-nums">
                    {formatRupiah(tampilan.perkiraan_tunai)}
                  </dd>
                </div>
                <div>
                  <dt className="opacity-80">Tunai dihitung</dt>
                  <dd className="text-lg font-semibold tabular-nums">
                    {formatRupiah(tampilan.tunai_dihitung)}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="opacity-80">Selisih</dt>
                  <dd className="text-2xl font-bold tabular-nums">
                    {formatRupiah(tampilan.selisih)}
                  </dd>
                </div>
                {tampilan.catatan ? (
                  <div className="sm:col-span-2">
                    <dt className="opacity-80">Catatan</dt>
                    <dd>{tampilan.catatan}</dd>
                  </div>
                ) : null}
                <div className="sm:col-span-2 text-xs opacity-80">
                  Ditutup {formatWaktu(tampilan.ditutup_pada)}
                </div>
              </dl>
            </section>
          ) : (
            <form
              onSubmit={simpan}
              className="max-w-md space-y-4 rounded-xl border border-neutral-200 bg-white p-5"
            >
              <h3 className="font-semibold text-neutral-900">Tutup kas harian</h3>
              {formError ? <Alert tone="error">{formError}</Alert> : null}
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium">Tunai dihitung di laci (Rp)</span>
                <input
                  inputMode="numeric"
                  required
                  value={form.tunaiDihitung}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, tunaiDihitung: e.target.value }))
                  }
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-lg tabular-nums"
                  placeholder="0"
                />
              </label>
              {selisihPratinjau !== null ? (
                <p
                  className={`rounded-lg border px-3 py-2 text-sm ${kelasSelisih(selisihPratinjau)}`}
                >
                  Pratinjau selisih (indikatif):{' '}
                  <strong className="tabular-nums">
                    {formatRupiah(selisihPratinjau)}
                  </strong>
                </p>
              ) : null}
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium">Catatan (opsional)</span>
                <textarea
                  rows={2}
                  value={form.catatan}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, catatan: e.target.value }))
                  }
                  className="rounded-lg border border-neutral-300 px-3 py-2"
                  placeholder="Contoh: ada uang receh di brankas"
                />
              </label>
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-medium text-white disabled:opacity-60"
              >
                {saving ? 'Menyimpan…' : 'Simpan tutup kas'}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  )
}