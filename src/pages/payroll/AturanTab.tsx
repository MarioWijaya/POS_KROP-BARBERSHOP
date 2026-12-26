import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { EmptyState } from '../../components/ui/EmptyState'
import { pesanError } from '../../lib/errors'
import { formatRupiah, formatTanggal, hariIniWita } from '../../lib/format'
import { formatAturanKomisi } from '../../lib/komisi'
import {
  SASARAN_DEFAULT_KOMISI,
  bulanKePeriode,
  labelBulan,
  modeAktif,
  muatAturanKomisi,
  muatKomisiTransaksi,
  periodeKeBulan,
  pratinjauDampak,
  setModeKomisi,
  validasiSetModeKomisi,
  type AturanKomisi,
  type JenisKomisi,
  type KomisiTransaksiRow,
  type ModeKomisi,
  type PratinjauDampakRow,
} from '../../lib/payroll'

export function AturanTab() {
  const [aturan, setAturan] = useState<AturanKomisi[]>([])
  const [histori, setHistori] = useState<KomisiTransaksiRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [modeLayanan, setModeLayanan] = useState<ModeKomisi | null>(null)
  const [modeProduk, setModeProduk] = useState<ModeKomisi | null>(null)

  const [jenis, setJenis] = useState<JenisKomisi>('layanan')
  const [mode, setMode] = useState<ModeKomisi>('nominal')
  const [berlakuMulai, setBerlakuMulai] = useState(() => hariIniWita())
  const [nilai, setNilai] = useState('')
  const [bulanPratinjau, setBulanPratinjau] = useState(() =>
    periodeKeBulan(`${hariIniWita().slice(0, 8)}01`),
  )
  const [pratinjau, setPratinjau] = useState<PratinjauDampakRow[] | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const perluReview = useMemo(
    () => aturan.filter((a) => a.perlu_review),
    [aturan],
  )

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const today = hariIniWita()
      const [rows, hist, ml, mp] = await Promise.all([
        muatAturanKomisi(),
        muatKomisiTransaksi(80),
        modeAktif('layanan', today),
        modeAktif('produk', today),
      ])
      setAturan(rows)
      setHistori(hist)
      setModeLayanan(ml)
      setModeProduk(mp)
    } catch (err) {
      setError(pesanError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  async function handlePratinjau() {
    setFormError(null)
    setPratinjau(null)
    const parsed = validasiSetModeKomisi({ jenis, mode, berlakuMulai, nilai })
    if (parsed.error) {
      setFormError(parsed.error)
      return
    }
    setSaving(true)
    try {
      const rows = await pratinjauDampak({
        jenis,
        mode,
        nilai: parsed.nilai,
        periode: bulanKePeriode(bulanPratinjau),
        sasaranId: SASARAN_DEFAULT_KOMISI,
      })
      setPratinjau(rows)
    } catch (err) {
      setFormError(pesanError(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleSimpan(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    const parsed = validasiSetModeKomisi({ jenis, mode, berlakuMulai, nilai })
    if (parsed.error) {
      setFormError(parsed.error)
      return
    }
    setSaving(true)
    try {
      await setModeKomisi({
        jenis,
        mode,
        berlakuMulai,
        nilaiDefault: parsed.nilai,
      })
      setPratinjau(null)
      await reload()
    } catch (err) {
      setFormError(pesanError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-neutral-900">Mode aktif hari ini</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Dibaca dari database (`fn_mode_aktif`). Perubahan aturan hanya lewat{' '}
          <code className="text-xs">fn_set_mode_komisi</code> — tidak menulis
          langsung ke <code className="text-xs">aturan_komisi</code>.
        </p>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-neutral-500">Layanan</dt>
            <dd className="font-medium text-neutral-900">{modeLayanan ?? 'Belum diatur'}</dd>
          </div>
          <div>
            <dt className="text-neutral-500">Produk</dt>
            <dd className="font-medium text-neutral-900">{modeProduk ?? 'Belum diatur'}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-neutral-900">
          Ubah default komisi
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          Berlaku untuk transaksi mendatang. Pratinjau dampak sebelum menyimpan.
        </p>
        <form className="mt-4 space-y-4" onSubmit={(e) => void handleSimpan(e)}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Jenis</span>
              <select
                value={jenis}
                onChange={(e) => setJenis(e.target.value as JenisKomisi)}
                className="rounded-lg border border-neutral-300 px-3 py-2"
              >
                <option value="layanan">Layanan</option>
                <option value="produk">Produk</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Mode</span>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as ModeKomisi)}
                className="rounded-lg border border-neutral-300 px-3 py-2"
              >
                <option value="nominal">Nominal</option>
                <option value="persen">Persen</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Berlaku mulai</span>
              <input
                type="date"
                value={berlakuMulai}
                onChange={(e) => setBerlakuMulai(e.target.value)}
                required
                className="rounded-lg border border-neutral-300 px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">
                Nilai default {mode === 'persen' ? '(%)' : '(Rp)'}
              </span>
              <input
                type="number"
                min={0}
                step={1}
                placeholder={mode === 'persen' ? 'Contoh: 10' : 'Contoh: 5000'}
                value={nilai}
                onChange={(e) => setNilai(e.target.value)}
                required
                className="rounded-lg border border-neutral-300 px-3 py-2"
              />
            </label>
          </div>
          <label className="flex max-w-xs flex-col gap-1 text-sm">
            <span className="font-medium">Pratinjau periode</span>
            <input
              type="month"
              value={bulanPratinjau}
              onChange={(e) => setBulanPratinjau(e.target.value)}
              className="rounded-lg border border-neutral-300 px-3 py-2"
            />
          </label>
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handlePratinjau()}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              Pratinjau dampak
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? 'Menyimpan…' : 'Simpan aturan'}
            </button>
          </div>
        </form>
        {pratinjau ? (
          <PratinjauPanel>
            <h3 className="text-sm font-semibold text-neutral-800">
              Hasil pratinjau ({labelBulan(bulanKePeriode(bulanPratinjau))})
            </h3>
            <div className="mt-2 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="text-xs text-neutral-500">
                    <th className="py-1">Barber</th>
                    <th className="py-1 text-right">Komisi lama</th>
                    <th className="py-1 text-right">Komisi baru</th>
                    <th className="py-1 text-right">Selisih</th>
                  </tr>
                </thead>
                <tbody>
                  {pratinjau.map((row) => (
                    <tr key={row.barber_id}>
                      <td className="py-1">{row.nama}</td>
                      <td className="py-1 text-right tabular-nums">
                        {formatRupiah(row.komisi_lama)}
                      </td>
                      <td className="py-1 text-right tabular-nums">
                        {formatRupiah(row.komisi_baru)}
                      </td>
                      <td className="py-1 text-right tabular-nums">
                        {formatRupiah(row.selisih)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </PratinjauPanel>
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-neutral-900">
          Garis waktu aturan
        </h2>
        {loading ? (
          <p className="text-sm text-neutral-500">Memuat…</p>
        ) : aturan.length === 0 ? (
          <EmptyState message="Belum ada aturan tercatat." />
        ) : (
          <ul className="space-y-2">
            {aturan.map((row) => (
              <li
                key={row.id}
                className="rounded-lg border border-neutral-200 bg-white px-4 py-3 text-sm"
              >
                <p className="font-medium text-neutral-900">
                  {row.label ?? (row.sasaran_id ? 'Override' : 'Default')} ·{' '}
                  {row.jenis}
                </p>
                <p className="text-neutral-600">
                  {formatAturanKomisi(row, row.jenis === 'layanan' ? 'kepala' : 'unit')}{' '}
                  · mulai {formatTanggal(row.berlaku_mulai)}
                  {row.berlaku_sampai
                    ? ` · sampai ${formatTanggal(row.berlaku_sampai)}`
                    : ' · masih berlaku'}
                </p>
                {row.perlu_review ? (
                  <span className="mt-1 inline-block text-xs font-medium text-amber-700">
                    Perlu ditinjau
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {perluReview.length > 0 ? (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h2 className="text-sm font-semibold text-amber-900">Perlu ditinjau</h2>
          <ul className="mt-2 list-inside list-disc text-sm text-amber-900">
            {perluReview.map((row) => (
              <li key={row.id}>
                {row.jenis} — {row.label ?? row.id} (mulai{' '}
                {formatTanggal(row.berlaku_mulai)})
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-neutral-900">
          Histori komisi per transaksi
        </h2>
        <p className="text-xs text-neutral-500">
          Nilai dikunci saat transaksi. Batalkan transaksi lewat Riwayat bila perlu.
        </p>
        {loading ? (
          <p className="text-sm text-neutral-500">Memuat…</p>
        ) : histori.length === 0 ? (
          <EmptyState message="Belum ada komisi tercatat." />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-600">
                <tr>
                  <th className="px-3 py-2.5">Transaksi</th>
                  <th className="px-3 py-2.5">Barber</th>
                  <th className="px-3 py-2.5">Jenis</th>
                  <th className="px-3 py-2.5 text-right">Nilai komisi</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody>
                {histori.map((row) => (
                  <tr key={row.id} className="border-b border-neutral-100">
                    <td className="px-3 py-2.5">
                      {row.transaksi ? (
                        <Link
                          to="/riwayat"
                          className="font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2"
                          title="Buka Riwayat untuk detail transaksi"
                        >
                          {row.transaksi.kode}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2.5">{row.barber?.nama ?? '—'}</td>
                    <td className="px-3 py-2.5">{row.jenis}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {formatRupiah(row.nilai_komisi)}
                    </td>
                    <td className="px-3 py-2.5">
                      {row.dibatalkan ? (
                        <span className="text-red-600">Dibatalkan</span>
                      ) : (
                        <span className="text-neutral-600">Aktif</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function PratinjauPanel({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
      {children}
    </div>
  )
}