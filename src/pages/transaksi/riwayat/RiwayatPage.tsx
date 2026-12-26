import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../../auth/useAuth'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Modal } from '../../../components/ui/Modal'
import { PageHeader } from '../../../components/ui/PageHeader'
import { KpiCard } from '../../../components/ui/KpiCard'
import { StatusPill } from '../../../components/ui/StatusPill'
import { pesanError } from '../../../lib/errors'
import { formatRupiah, formatWaktu, hariIniWita } from '../../../lib/format'
import { useAsyncData } from '../../../lib/hooks/useAsyncData'
import type { MetodeBayar } from '../../../lib/transaksi'
import {
  LABEL_METODE,
  muatDaftarTransaksi,
  muatDetailTransaksi,
  namaBarberDariItem,
  validasiVoid,
  voidTransaksi,
  type FilterRiwayat,
  type StatusTransaksi,
  type TransaksiDetail,
  type TransaksiRingkas,
} from '../../../lib/riwayat'
import { supabase } from '../../../lib/supabase'
import type { Database } from '../../../types/database'

type Barber = Database['public']['Tables']['barber']['Row']
type Outlet = Database['public']['Tables']['outlet']['Row']

const METODE_OPTIONS: { value: MetodeBayar | ''; label: string }[] = [
  { value: '', label: 'Semua metode' },
  { value: 'tunai', label: 'Tunai' },
  { value: 'qris', label: 'QRIS' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'kartu', label: 'Kartu' },
]

const STATUS_OPTIONS: { value: StatusTransaksi | ''; label: string }[] = [
  { value: '', label: 'Semua status' },
  { value: 'selesai', label: 'Selesai' },
  { value: 'dibatalkan', label: 'Dibatalkan' },
]

function awalBulanWita(): string {
  const today = hariIniWita()
  return `${today.slice(0, 8)}01`
}

function filterAwal(): FilterRiwayat {
  return {
    tanggalDari: awalBulanWita(),
    tanggalSampai: hariIniWita(),
    outletId: '',
    metode: '',
    barberId: '',
    layananId: '',
    produkId: '',
    status: '',
  }
}

/** Query dari Payroll & Komisi: barberId, outletId, tanggalDari, tanggalSampai */
function filterDariUrl(sp: URLSearchParams): FilterRiwayat | null {
  const tanggalDari = sp.get('tanggalDari')
  const tanggalSampai = sp.get('tanggalSampai')
  const barberId = sp.get('barberId')
  const outletId = sp.get('outletId')
  const layananId = sp.get('layananId')
  const produkId = sp.get('produkId')
  const metode = sp.get('metode')
  const status = sp.get('status')
  if (
    !tanggalDari &&
    !tanggalSampai &&
    !barberId &&
    !outletId &&
    !layananId &&
    !produkId &&
    !metode &&
    !status
  ) {
    return null
  }
  const base = filterAwal()
  return {
    ...base,
    tanggalDari: tanggalDari ?? base.tanggalDari,
    tanggalSampai: tanggalSampai ?? base.tanggalSampai,
    barberId: barberId ?? '',
    layananId: layananId ?? '',
    produkId: produkId ?? '',
    outletId: outletId ?? '',
    metode: (metode as MetodeBayar | null) ?? '',
    status: (status as StatusTransaksi | null) ?? '',
  }
}

async function muatOpsiFilter(): Promise<{ barber: Barber[]; outlet: Outlet[] }> {
  const [barberRes, outletRes] = await Promise.all([
    supabase.from('barber').select('*').eq('aktif', true).order('nama'),
    supabase.from('outlet').select('*').eq('aktif', true).order('nama'),
  ])
  if (barberRes.error) throw barberRes.error
  if (outletRes.error) throw outletRes.error
  return {
    barber: barberRes.data ?? [],
    outlet: outletRes.data ?? [],
  }
}

function StatusBadge({ status }: { status: StatusTransaksi }) {
  if (status === 'selesai') {
    return <StatusPill label="Lunas" variant="success" />
  }
  return <StatusPill label="Dibatalkan" variant="danger" />
}

type DetailPanelProps = {
  detail: TransaksiDetail | null
  loading: boolean
  error: string | null
  isPemilik: boolean
}

function DetailPanel({
  detail,
  loading,
  error,
  isPemilik,
}: DetailPanelProps) {
  if (loading) {
    return <p className="text-sm text-neutral-500">Memuat detail…</p>
  }
  if (error) {
    return <Alert tone="error">{error}</Alert>
  }
  if (!detail) return null

  const bisaVoid = detail.status === 'selesai'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-mono text-sm font-semibold text-neutral-900">
          {detail.kode}
        </p>
        <StatusBadge status={detail.status} />
      </div>

      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <dt className="text-neutral-500">Cabang</dt>
        <dd className="text-neutral-900">{detail.outlet?.nama ?? '—'}</dd>
        <dt className="text-neutral-500">Waktu</dt>
        <dd className="text-neutral-900">{formatWaktu(detail.waktu)}</dd>
        <dt className="text-neutral-500">Kasir</dt>
        <dd className="text-neutral-900">{detail.kasir?.nama ?? '—'}</dd>
        <dt className="text-neutral-500">Pelanggan</dt>
        <dd className="text-neutral-900">{detail.pelanggan?.nama ?? 'Walk-in'}</dd>
        <dt className="text-neutral-500">Metode bayar</dt>
        <dd className="text-neutral-900">
          {LABEL_METODE[detail.metode_bayar]}
        </dd>
        {detail.promo ? (
          <>
            <dt className="text-neutral-500">Promo</dt>
            <dd className="text-neutral-900">
              {detail.promo.kode} — {detail.promo.nama}
            </dd>
          </>
        ) : null}
      </dl>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-neutral-900">Item</h3>
        <TableScroll>
          <DetailItemsTable items={detail.item_transaksi} />
        </TableScroll>
      </div>

      <dl className="space-y-1 border-t border-neutral-200 pt-4 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-neutral-500">Subtotal</dt>
          <dd className="font-medium text-neutral-900">
            {formatRupiah(detail.subtotal)}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-neutral-500">Potongan promo</dt>
          <dd>{formatRupiah(detail.potongan_promo)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-neutral-500">Diskon manual</dt>
          <dd>{formatRupiah(detail.diskon_manual)}</dd>
        </div>
        {detail.diskon_manual > 0 && detail.alasan_diskon ? (
          <p className="text-xs text-neutral-500">
            Alasan diskon: {detail.alasan_diskon}
          </p>
        ) : null}
        <div className="flex justify-between gap-4 border-t border-neutral-100 pt-2 text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatRupiah(detail.total)}</dd>
        </div>
        {detail.metode_bayar === 'tunai' ? (
          <>
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-500">Uang diterima</dt>
              <dd>{formatRupiah(detail.uang_diterima)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-neutral-500">Kembalian</dt>
              <dd>{formatRupiah(detail.kembalian)}</dd>
            </div>
          </>
        ) : null}
      </dl>

      {detail.status === 'dibatalkan' ? (
        <Alert tone="info">
          Dibatalkan pada {formatWaktu(detail.void_pada)}.
          {detail.void_alasan ? (
            <>
              {' '}
              Alasan: <strong>{detail.void_alasan}</strong>
            </>
          ) : null}
        </Alert>
      ) : null}

      {bisaVoid ? (
        <p className="text-xs text-neutral-500">
          Pembatalan akan memanggil{' '}
          <code className="rounded bg-neutral-100 px-1">fn_void_transaksi</code>{' '}
          di database (stok/komisi ditangani server). Komisi tidak ditampilkan di
          layar ini{isPemilik ? '' : ' sesuai hak akses kasir'}.
        </p>
      ) : null}
    </div>
  )
}

function DetailItemsTable({
  items,
}: {
  items: TransaksiDetail['item_transaksi']
}) {
  if (items.length === 0) {
    return <p className="text-sm text-neutral-500">Tidak ada item.</p>
  }
  return (
    <TableScroll>
      <table className="w-full min-w-[32rem] text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-xs text-neutral-500">
            <th className="py-2 pr-2 font-medium">Item</th>
            <th className="py-2 pr-2 font-medium">Barber</th>
            <th className="py-2 pr-2 text-right font-medium">Qty</th>
            <th className="py-2 pr-2 text-right font-medium">Harga</th>
            <th className="py-2 text-right font-medium">Nilai</th>
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id} className="border-b border-neutral-100">
              <td className="py-2 pr-2">
                <span className="font-medium text-neutral-900">
                  {row.nama_saat_itu}
                </span>
                <span className="ml-1 text-xs capitalize text-neutral-500">
                  ({row.jenis})
                </span>
              </td>
              <td className="py-2 pr-2 text-neutral-700">
                {row.barber?.nama ?? '—'}
              </td>
              <td className="py-2 pr-2 text-right tabular-nums">{row.jumlah}</td>
              <td className="py-2 pr-2 text-right tabular-nums">
                {formatRupiah(row.harga_saat_itu)}
              </td>
              <td className="py-2 text-right tabular-nums">
                {formatRupiah(row.nilai)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  )
}

function TableScroll({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={`overflow-x-auto ${className}`}>{children}</div>
}

export function RiwayatPage() {
  const { isPemilik } = useAuth()
  const [searchParams] = useSearchParams()
  const filterUrl = useMemo(() => filterDariUrl(searchParams), [searchParams])
  const [draft, setDraft] = useState<FilterRiwayat>(() =>
    filterUrl ?? filterAwal(),
  )
  const [applied, setApplied] = useState<FilterRiwayat>(() =>
    filterUrl ?? filterAwal(),
  )

  useEffect(() => {
    if (!filterUrl) return
    setDraft(filterUrl)
    setApplied(filterUrl)
  }, [filterUrl])

  const detailParam = searchParams.get('detail')

  const loaderOpsi = useCallback(() => muatOpsiFilter(), [])
  const { data: opsi, loading: loadingOpsi } = useAsyncData(loaderOpsi, {
    barber: [],
    outlet: [],
  })

  const loaderDaftar = useCallback(
    () => muatDaftarTransaksi(applied),
    [applied],
  )
  const {
    data: daftar,
    loading: loadingDaftar,
    error: errorDaftar,
    reload,
  } = useAsyncData(loaderDaftar, [] as TransaksiRingkas[])

  const perHalaman = 10
  const [halaman, setHalaman] = useState(1)
  const totalHalaman = Math.max(1, Math.ceil(daftar.length / perHalaman))
  const halamanAktif = Math.min(halaman, totalHalaman)
  const daftarHalaman = daftar.slice(
    (halamanAktif - 1) * perHalaman,
    halamanAktif * perHalaman,
  )

  useEffect(() => {
    setHalaman(1)
  }, [applied])

  const [detailOpen, setDetailOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [detail, setDetail] = useState<TransaksiDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  useEffect(() => {
    if (!detailParam || loadingDaftar) return
    const row = daftar.find((r) => r.id === detailParam)
    if (row && detailId !== row.id) void bukaDetail(row)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailParam, loadingDaftar, daftar])

  const [voidOpen, setVoidOpen] = useState(false)
  const [voidAlasan, setVoidAlasan] = useState('')
  const [voidError, setVoidError] = useState<string | null>(null)
  const [voidSaving, setVoidSaving] = useState(false)

  const tampilkanKolomOutlet = isPemilik

  const terapkanFilter = (event: FormEvent) => {
    event.preventDefault()
    if (draft.tanggalDari && draft.tanggalSampai && draft.tanggalDari > draft.tanggalSampai) {
      return
    }
    setApplied({ ...draft })
  }

  const filterInvalid = useMemo(
    () =>
      Boolean(
        draft.tanggalDari &&
          draft.tanggalSampai &&
          draft.tanggalDari > draft.tanggalSampai,
      ),
    [draft.tanggalDari, draft.tanggalSampai],
  )

  const ringkasan = useMemo(() => {
    let omzet = 0
    let lunas = 0
    let batal = 0
    for (const row of daftar) {
      if (row.status === 'selesai') {
        lunas += 1
        omzet += row.total
      } else if (row.status === 'dibatalkan') {
        batal += 1
      }
    }
    return { omzet, lunas, batal, total: daftar.length }
  }, [daftar])

  async function bukaDetail(row: TransaksiRingkas) {
    setDetailOpen(true)
    setDetailId(row.id)
    setDetail(null)
    setDetailLoading(true)
    setDetailError(null)
    try {
      const data = await muatDetailTransaksi(row.id)
      setDetail(data)
    } catch (err) {
      setDetailError(pesanError(err))
    } finally {
      setDetailLoading(false)
    }
  }

  function tutupDetail() {
    setDetailOpen(false)
    setDetailId(null)
    setDetail(null)
    setVoidOpen(false)
    setVoidAlasan('')
    setVoidError(null)
  }

  function bukaVoid() {
    setVoidAlasan('')
    setVoidError(null)
    setVoidOpen(true)
  }

  async function konfirmasiVoid(event: FormEvent) {
    event.preventDefault()
    if (!detailId) return
    const validasi = validasiVoid(voidAlasan)
    if (validasi) {
      setVoidError(validasi)
      return
    }
    setVoidSaving(true)
    setVoidError(null)
    try {
      const updated = await voidTransaksi(detailId, voidAlasan)
      setDetail((prev) => (prev ? { ...prev, ...updated } : prev))
      setVoidOpen(false)
      setVoidAlasan('')
      await reload()
    } catch (err) {
      setVoidError(pesanError(err))
    } finally {
      setVoidSaving(false)
    }
  }

  return (
    <div className="pos-page w-full">
      <PageHeader
        description="Daftar transaksi dengan filter tanggal, metode, barber, dan cabang. Detail dan pembatalan dengan alasan."
        actions={
          <button
            type="button"
            onClick={() => void reload()}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-800"
          >
            Muat ulang
          </button>
        }
      />

      <form
        onSubmit={terapkanFilter}
        className="mb-6 grid gap-3 rounded-2xl border border-neutral-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Dari tanggal</span>
          <input
            type="date"
            value={draft.tanggalDari}
            onChange={(e) =>
              setDraft((d) => ({ ...d, tanggalDari: e.target.value }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Sampai tanggal</span>
          <input
            type="date"
            value={draft.tanggalSampai}
            onChange={(e) =>
              setDraft((d) => ({ ...d, tanggalSampai: e.target.value }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2"
          />
        </label>
        {isPemilik ? (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-700">Cabang</span>
            <select
              value={draft.outletId}
              onChange={(e) =>
                setDraft((d) => ({ ...d, outletId: e.target.value }))
              }
              className="rounded-lg border border-neutral-300 px-3 py-2"
              disabled={loadingOpsi}
            >
              <option value="">Semua cabang</option>
              {opsi.outlet.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nama}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Metode bayar</span>
          <select
            value={draft.metode}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                metode: e.target.value as MetodeBayar | '',
              }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2"
          >
            {METODE_OPTIONS.map((m) => (
              <option key={m.value || 'all'} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Barber</span>
          <select
            value={draft.barberId}
            onChange={(e) =>
              setDraft((d) => ({ ...d, barberId: e.target.value }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2"
            disabled={loadingOpsi}
          >
            <option value="">Semua barber</option>
            {opsi.barber.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nama}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Status</span>
          <select
            value={draft.status}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                status: e.target.value as StatusTransaksi | '',
              }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value || 'all'} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <FilterActions filterInvalid={filterInvalid} />
      </form>

      {filterInvalid ? (
        <Alert tone="error">
          Tanggal &quot;dari&quot; tidak boleh setelah tanggal &quot;sampai&quot;.
        </Alert>
      ) : null}

      {errorDaftar ? <Alert tone="error">{errorDaftar}</Alert> : null}

      {!loadingDaftar && !filterInvalid && daftar.length > 0 ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <KpiCard
            variant="dark"
            label="Total omzet (lunas)"
            value={formatRupiah(ringkasan.omzet)}
            footnote={`${ringkasan.lunas} transaksi lunas · maks. 200 baris`}
          />
          <KpiCard
            label="Total transaksi"
            value={String(ringkasan.total)}
            footnote="Sesuai filter terapan"
          />
          <KpiCard
            label="Dibatalkan"
            value={String(ringkasan.batal)}
            footnote={ringkasan.batal > 0 ? 'Tidak masuk omzet' : 'Tidak ada void pada filter ini'}
          />
        </div>
      ) : null}

      {loadingDaftar ? (
        <p className="text-sm text-neutral-500">Memuat transaksi…</p>
      ) : daftar.length === 0 ? (
        <EmptyState message="Belum ada transaksi untuk filter ini." />
      ) : (
        <TableScroll className="rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-krop-canvas text-xs font-semibold uppercase tracking-wider text-neutral-500">
                <th className="py-3 pr-3 font-medium">Kode</th>
                <th className="py-3 pr-3 font-medium">Waktu</th>
                {tampilkanKolomOutlet ? (
                  <th className="py-3 pr-3 font-medium">Cabang</th>
                ) : null}
                <th className="py-3 pr-3 font-medium">Barber</th>
                <th className="py-3 pr-3 font-medium">Metode</th>
                <th className="py-3 pr-3 text-right font-medium">Total</th>
                <th className="py-3 pr-3 font-medium">Status</th>
                <th className="py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {daftarHalaman.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-neutral-100 hover:bg-neutral-50"
                >
                  <td className="py-3 pr-3 font-mono text-xs font-medium text-neutral-900">
                    {row.kode}
                  </td>
                  <td className="py-3 pr-3 text-neutral-700">
                    {formatWaktu(row.waktu)}
                  </td>
                  {tampilkanKolomOutlet ? (
                    <td className="py-3 pr-3 text-neutral-700">
                      {row.outlet?.nama ?? '—'}
                    </td>
                  ) : null}
                  <td className="py-3 pr-3 text-neutral-700">
                    {namaBarberDariItem(row.item_transaksi)}
                  </td>
                  <td className="py-3 pr-3 text-neutral-700">
                    {LABEL_METODE[row.metode_bayar]}
                  </td>
                  <td className="py-3 pr-3 text-right font-medium tabular-nums">
                    {formatRupiah(row.total)}
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void bukaDetail(row)}
                      className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-white"
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}

      {!loadingDaftar && !filterInvalid && daftar.length > perHalaman ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-neutral-600">
          <p>
            Menampilkan{' '}
            <span className="font-semibold text-neutral-900">
              {(halamanAktif - 1) * perHalaman + 1}–
              {Math.min(halamanAktif * perHalaman, daftar.length)}
            </span>{' '}
            dari{' '}
            <span className="font-semibold text-neutral-900">
              {daftar.length}
            </span>{' '}
            transaksi
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHalaman((p) => Math.max(1, p - 1))}
              disabled={halamanAktif <= 1}
              className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span className="min-w-[64px] text-center text-xs font-semibold tabular-nums text-neutral-700">
              {halamanAktif} / {totalHalaman}
            </span>
            <button
              type="button"
              onClick={() => setHalaman((p) => Math.min(totalHalaman, p + 1))}
              disabled={halamanAktif >= totalHalaman}
              className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      ) : null}

      <Modal
        open={detailOpen}
        title="Detail transaksi"
        onClose={tutupDetail}
        size="lg"
        footer={
          detail?.status === 'selesai' ? (
            <>
              <button
                type="button"
                onClick={tutupDetail}
                className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={bukaVoid}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Batalkan transaksi
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={tutupDetail}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
            >
              Tutup
            </button>
          )
        }
      >
        <DetailPanel
          detail={detail}
          loading={detailLoading}
          error={detailError}
          isPemilik={isPemilik}
        />
      </Modal>

      <Modal
        open={voidOpen}
        title="Batalkan transaksi"
        onClose={() => setVoidOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setVoidOpen(false)}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium"
              disabled={voidSaving}
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-void-transaksi"
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              disabled={voidSaving}
            >
              {voidSaving ? 'Memproses…' : 'Ya, batalkan'}
            </button>
          </>
        }
      >
        <form id="form-void-transaksi" onSubmit={konfirmasiVoid}>
          <p className="mb-3 text-sm text-neutral-600">
            Pembatalan tidak menghapus data. Stok dan komisi di-rollback oleh
            database. Masukkan alasan yang jelas.
          </p>
          {voidError ? (
            <div className="mb-3">
              <Alert tone="error">{voidError}</Alert>
            </div>
          ) : null}
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-700">Alasan</span>
            <textarea
              value={voidAlasan}
              onChange={(e) => setVoidAlasan(e.target.value)}
              rows={4}
              required
              className="rounded-lg border border-neutral-300 px-3 py-2"
              placeholder="Contoh: Salah input layanan / duplikasi transaksi"
            />
          </label>
        </form>
      </Modal>
    </div>
  )
}

function FilterActions({ filterInvalid }: { filterInvalid: boolean }) {
  return (
    <div className="flex items-end sm:col-span-2 lg:col-span-3">
      <button
        type="submit"
        disabled={filterInvalid}
        className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        Terapkan filter
      </button>
    </div>
  )
}