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
import {
  TablePagination,
  gunakanPotonganHalaman,
} from '../../components/ui/TablePagination'
import { pesanError } from '../../lib/errors'
import { formatRupiah, formatTanggal, hariIniWita } from '../../lib/format'
import { cariAturanBerlaku, formatAturanKomisi } from '../../lib/komisi'
import {
  SASARAN_DEFAULT_KOMISI,
  bulanKePeriode,
  labelBulan,
  modeAktif,
  muatAturanKomisi,
  muatDaftarProdukKomisi,
  muatKomisiTransaksi,
  periodeKeBulan,
  pratinjauDampak,
  setKomisiSasaran,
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

  const [daftarProduk, setDaftarProduk] = useState<{ id: string; nama: string }[]>([])
  const [produkId, setProdukId] = useState('')
  const [modeProdukOverride, setModeProdukOverride] = useState<ModeKomisi>('nominal')
  const [berlakuMulaiProduk, setBerlakuMulaiProduk] = useState(() => hariIniWita())
  const [nilaiProduk, setNilaiProduk] = useState('')
  const [produkFormError, setProdukFormError] = useState<string | null>(null)
  const [savingProduk, setSavingProduk] = useState(false)
  const [halamanHistori, setHalamanHistori] = useState(1)
  const [halamanAturan, setHalamanAturan] = useState(1)
  const perHistori = 10
  const perAturan = 10

  const perluReview = useMemo(
    () => aturan.filter((a) => a.perlu_review),
    [aturan],
  )

  const labelProduk = useMemo(() => {
    const map = new Map(daftarProduk.map((p) => [p.id, p.nama]))
    return (sasaranId: string | null) => {
      if (!sasaranId) return null
      return map.get(sasaranId) ?? null
    }
  }, [daftarProduk])

  const aturanProdukOverride = useMemo(
    () => aturan.filter((a) => a.jenis === 'produk' && a.sasaran_id),
    [aturan],
  )

  const historiHalaman = gunakanPotonganHalaman(
    histori,
    halamanHistori,
    perHistori,
  )
  const aturanHalaman = gunakanPotonganHalaman(
    aturan,
    halamanAturan,
    perAturan,
  )

  useEffect(() => {
    setHalamanHistori(1)
  }, [histori.length])

  useEffect(() => {
    setHalamanAturan(1)
  }, [aturan.length])

  const reload = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true)
    setError(null)
    try {
      const today = hariIniWita()
      const [rows, hist, ml, mp, produk] = await Promise.all([
        muatAturanKomisi(),
        muatKomisiTransaksi(80),
        modeAktif('layanan', today),
        modeAktif('produk', today),
        muatDaftarProdukKomisi(),
      ])
      setAturan(rows)
      setHistori(hist)
      setModeLayanan(ml)
      setModeProduk(mp)
      setDaftarProduk(produk)
      setProdukId((prev) => {
        if (prev && produk.some((p) => p.id === prev)) return prev
        return produk[0]?.id ?? ''
      })
    } catch (err) {
      setError(pesanError(err))
    } finally {
      if (!opts?.silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  useEffect(() => {
    if (!produkId) return
    const today = hariIniWita()
    const berlaku = cariAturanBerlaku(aturan, 'produk', produkId, today)
    if (!berlaku || berlaku.sasaran_id !== produkId) {
      setModeProdukOverride(modeProduk ?? 'nominal')
      setNilaiProduk('')
      return
    }
    setModeProdukOverride(berlaku.mode)
    setNilaiProduk(
      String(berlaku.mode === 'persen' ? (berlaku.persen ?? 0) : (berlaku.nominal ?? 0)),
    )
    if (berlaku.berlaku_mulai) {
      setBerlakuMulaiProduk(berlaku.berlaku_mulai)
    }
  }, [produkId, aturan, modeProduk])

  async function handleSimpanProduk(event: FormEvent) {
    event.preventDefault()
    setProdukFormError(null)
    if (!produkId) {
      setProdukFormError('Pilih produk terlebih dahulu.')
      return
    }
    const parsed = validasiSetModeKomisi({
      jenis: 'produk',
      mode: modeProdukOverride,
      berlakuMulai: berlakuMulaiProduk,
      nilai: nilaiProduk,
    })
    if (parsed.error) {
      setProdukFormError(parsed.error)
      return
    }
    const nama =
      daftarProduk.find((p) => p.id === produkId)?.nama ?? 'Produk'
    setSavingProduk(true)
    try {
      await setKomisiSasaran({
        jenis: 'produk',
        sasaranId: produkId,
        mode: modeProdukOverride,
        berlakuMulai: berlakuMulaiProduk,
        nilai: parsed.nilai,
        label: `Komisi: ${nama}`,
      })
      await reload({ silent: true })
    } catch (err) {
      setProdukFormError(pesanError(err))
    } finally {
      setSavingProduk(false)
    }
  }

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
          Cara hitung komisi yang dipakai untuk transaksi baru hari ini. Ubah lewat
          form di bawah — aturan lama tetap mengunci nilai di transaksi yang sudah
          jadi.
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
          Default global untuk semua layanan atau semua produk. Untuk komisi per produk,
          gunakan bagian di bawah. Pratinjau dampak sebelum menyimpan.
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
                <option value="layanan">Layanan (default)</option>
                <option value="produk">Produk (default semua)</option>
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

      <section className="rounded-xl border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-neutral-900">Komisi per produk</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Pilih produk, lalu atur komisi khusus. Nilai ini menggantikan default
          produk untuk transaksi baru setelah tanggal berlaku.
        </p>
        {daftarProduk.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-500">
            Belum ada produk aktif. Tambahkan di menu Master Produk.
          </p>
        ) : (
          <form className="mt-4 space-y-4" onSubmit={(e) => void handleSimpanProduk(e)}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="flex flex-col gap-1 text-sm sm:col-span-2 lg:col-span-2">
                <span className="font-medium">Produk</span>
                <select
                  value={produkId}
                  onChange={(e) => setProdukId(e.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2"
                  required
                >
                  {daftarProduk.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium">Mode</span>
                <select
                  value={modeProdukOverride}
                  onChange={(e) => setModeProdukOverride(e.target.value as ModeKomisi)}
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
                  value={berlakuMulaiProduk}
                  onChange={(e) => setBerlakuMulaiProduk(e.target.value)}
                  required
                  className="rounded-lg border border-neutral-300 px-3 py-2"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm lg:col-span-2">
                <span className="font-medium">
                  Nilai {modeProdukOverride === 'persen' ? '(%)' : '(Rp)'}
                </span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  placeholder={
                    modeProdukOverride === 'persen' ? 'Contoh: 10' : 'Contoh: 5000'
                  }
                  value={nilaiProduk}
                  onChange={(e) => setNilaiProduk(e.target.value)}
                  required
                  className="rounded-lg border border-neutral-300 px-3 py-2"
                />
              </label>
            </div>
            {produkFormError ? <Alert tone="error">{produkFormError}</Alert> : null}
            <button
              type="submit"
              disabled={savingProduk}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {savingProduk ? 'Menyimpan…' : 'Simpan komisi produk'}
            </button>
          </form>
        )}
        {aturanProdukOverride.length > 0 ? (
          <div className="mt-4 border-t border-neutral-100 pt-4">
            <h3 className="text-sm font-semibold text-neutral-800">
              Produk dengan override aktif/tercatat
            </h3>
            <ul className="mt-2 space-y-1 text-sm text-neutral-600">
              {Array.from(
                new Set(aturanProdukOverride.map((a) => a.sasaran_id).filter(Boolean)),
              ).map((id) => {
                const nama = labelProduk(id) ?? id
                const terbaru = aturanProdukOverride.find((a) => a.sasaran_id === id)
                return (
                  <li key={id}>
                    <button
                      type="button"
                      className="text-left font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2"
                      onClick={() => setProdukId(id!)}
                    >
                      {nama}
                    </button>
                    {terbaru ? (
                      <span className="text-neutral-500">
                        {' '}
                        — {formatAturanKomisi(terbaru, 'unit')}
                      </span>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </div>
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
            {aturanHalaman.potongan.map((row) => (
              <li
                key={row.id}
                className="rounded-lg border border-neutral-200 bg-white px-4 py-3 text-sm"
              >
                <p className="font-medium text-neutral-900">
                  {row.jenis === 'produk' && row.sasaran_id
                    ? (labelProduk(row.sasaran_id) ?? row.label ?? 'Produk')
                    : (row.label ?? (row.sasaran_id ? 'Override' : 'Default'))}{' '}
                  · {row.jenis}
                  {row.sasaran_id && row.jenis === 'produk' ? ' (per produk)' : ''}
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
        {!loading && aturan.length > perAturan ? (
          <TablePagination
            halaman={aturanHalaman.halamanAktif}
            totalHalaman={aturanHalaman.totalHalaman}
            totalItem={aturan.length}
            perHalaman={perAturan}
            onHalaman={setHalamanAturan}
            labelItem="aturan"
          />
        ) : null}
      </section>

      {perluReview.length > 0 ? (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h2 className="text-sm font-semibold text-amber-900">Perlu ditinjau</h2>
          <ul className="mt-2 list-inside list-disc text-sm text-amber-900">
            {perluReview.map((row) => (
              <li key={row.id}>
                {row.jenis} —{' '}
                {row.jenis === 'produk' && row.sasaran_id
                  ? (labelProduk(row.sasaran_id) ?? row.label ?? row.id)
                  : (row.label ?? row.id)}{' '}
                (mulai {formatTanggal(row.berlaku_mulai)})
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
                {historiHalaman.potongan.map((row) => (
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
        {!loading && histori.length > perHistori ? (
          <TablePagination
            halaman={historiHalaman.halamanAktif}
            totalHalaman={historiHalaman.totalHalaman}
            totalItem={histori.length}
            perHalaman={perHistori}
            onHalaman={setHalamanHistori}
            labelItem="baris"
          />
        ) : null}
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