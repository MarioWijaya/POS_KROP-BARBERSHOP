import { useCallback, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/ui/PageHeader'
import { Alert } from '../../components/ui/Alert'
import { EmptyState } from '../../components/ui/EmptyState'
import { pesanError } from '../../lib/errors'
import { formatRupiah, formatTanggal, hariIniWita } from '../../lib/format'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import {
  muatDaftarPengeluaran,
  muatDaftarTutupKas,
  kelasSelisih,
} from '../../lib/kas-operasional'
import {
  linkKeRiwayat,
  muatRingkasanLaporan,
  validasiFilterPeriode,
  type BarisBreakdown,
  type FilterPeriode,
} from '../../lib/ringkasan'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'

type TabId = 'penjualan' | 'pengeluaran' | 'tutup'

type Outlet = Database['public']['Tables']['outlet']['Row']

function awalBulanWita(): string {
  const today = hariIniWita()
  return `${today.slice(0, 8)}01`
}

function filterAwal(): FilterPeriode {
  return {
    tanggalDari: awalBulanWita(),
    tanggalSampai: hariIniWita(),
    outletId: '',
  }
}

async function muatOutlet() {
  const res = await supabase
    .from('outlet')
    .select('*')
    .eq('aktif', true)
    .order('nama')
  if (res.error) throw res.error
  return res.data ?? []
}

function TabelBreakdown({
  title,
  rows,
  linkBaris,
}: {
  title: string
  rows: BarisBreakdown[]
  linkBaris: (row: BarisBreakdown) => string
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-500">
        {title}: tidak ada penjualan pada filter ini.
      </div>
    )
  }
  return (
    <section className="rounded-xl border border-neutral-200 bg-white">
      <h3 className="border-b border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-800">
        {title}
      </h3>
      <table className="min-w-full text-left text-sm">
        <thead className="text-neutral-600">
          <tr>
            <th className="px-4 py-2 font-medium">Nama</th>
            <th className="px-4 py-2 text-right font-medium">Qty</th>
            <th className="px-4 py-2 text-right font-medium">Nilai</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-neutral-100">
              <td className="px-4 py-2 font-medium text-neutral-900">{row.nama}</td>
              <td className="px-4 py-2 text-right tabular-nums">{row.qty}</td>
              <td className="px-4 py-2 text-right tabular-nums">
                <Link
                  to={linkBaris(row)}
                  className="font-medium hover:underline"
                >
                  {formatRupiah(row.nilai)}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function LaporanTabBar({
  active,
  onChange,
}: {
  active: TabId
  onChange: (t: TabId) => void
}) {
  const items: { id: TabId; label: string }[] = [
    { id: 'penjualan', label: 'Penjualan' },
    { id: 'pengeluaran', label: 'Pengeluaran' },
    { id: 'tutup', label: 'Tutup kas' },
  ]
  return (
    <div className="mb-6 flex flex-wrap gap-2 border-b border-neutral-200 pb-2">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
            active === item.id
              ? 'bg-neutral-900 text-white'
              : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

export function LaporanPage() {
  const [tab, setTab] = useState<TabId>('penjualan')
  const [draft, setDraft] = useState(filterAwal)
  const [applied, setApplied] = useState(filterAwal)
  const [filterError, setFilterError] = useState<string | null>(null)

  const { data: outlet } = useAsyncData(muatOutlet, [] as Outlet[])

  const loaderPenjualan = useCallback(
    () => muatRingkasanLaporan(applied),
    [applied],
  )
  const penjualan = useAsyncData(loaderPenjualan, null)

  const loaderPengeluaran = useCallback(
    () => muatDaftarPengeluaran(applied),
    [applied],
  )
  const pengeluaran = useAsyncData(loaderPengeluaran, [])

  const loaderTutup = useCallback(() => muatDaftarTutupKas(applied), [applied])
  const tutup = useAsyncData(loaderTutup, [])

  function terapkan(e: FormEvent) {
    e.preventDefault()
    const galat = validasiFilterPeriode(draft)
    setFilterError(galat)
    if (galat) return
    setApplied({ ...draft })
  }

  const linkFilter = linkKeRiwayat({
    tanggalDari: applied.tanggalDari,
    tanggalSampai: applied.tanggalSampai,
    outletId: applied.outletId || undefined,
    status: 'selesai',
  })

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Laporan"
        description="Rekap per periode dan cabang. Angka penjualan mengarah ke Riwayat; pembanding otomatis dengan periode sebelumnya (panjang hari sama)."
      />

      <form
        onSubmit={terapkan}
        className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border border-neutral-200 bg-white p-4"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Dari</span>
          <input
            type="date"
            value={draft.tanggalDari}
            onChange={(e) =>
              setDraft((f) => ({ ...f, tanggalDari: e.target.value }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2"
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Sampai</span>
          <input
            type="date"
            value={draft.tanggalSampai}
            onChange={(e) =>
              setDraft((f) => ({ ...f, tanggalSampai: e.target.value }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2"
            required
          />
        </label>
        <label className="flex min-w-[10rem] flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Cabang</span>
          <select
            value={draft.outletId}
            onChange={(e) =>
              setDraft((f) => ({ ...f, outletId: e.target.value }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2"
          >
            <option value="">Semua cabang</option>
            {outlet.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nama}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
        >
          Terapkan
        </button>
      </form>

      {filterError ? <Alert tone="error">{filterError}</Alert> : null}

      <LaporanTabBar active={tab} onChange={setTab} />

      {tab === 'penjualan' ? (
        <div className="space-y-6">
          {penjualan.error ? (
            <Alert tone="error">{pesanError(penjualan.error)}</Alert>
          ) : penjualan.loading || !penjualan.data ? (
            <p className="text-sm text-neutral-600">Memuat penjualan…</p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Link
                  to={linkFilter}
                  className="rounded-xl border border-neutral-200 bg-white p-4 hover:border-neutral-400"
                >
                  <div className="text-xs font-medium uppercase text-neutral-500">
                    Pendapatan
                  </div>
                  <div className="mt-1 text-xl font-semibold tabular-nums">
                    {formatRupiah(penjualan.data.sekarang.pendapatan)}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    Periode lalu:{' '}
                    {formatRupiah(penjualan.data.lalu.pendapatan)}
                  </p>
                </Link>
                <Link
                  to={linkFilter}
                  className="rounded-xl border border-neutral-200 bg-white p-4 hover:border-neutral-400"
                >
                  <div className="text-xs font-medium uppercase text-neutral-500">
                    Transaksi
                  </div>
                  <div className="mt-1 text-xl font-semibold tabular-nums">
                    {penjualan.data.sekarang.jumlahTransaksi}
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    Periode lalu: {penjualan.data.lalu.jumlahTransaksi}
                  </p>
                </Link>
                <Link
                  to={linkFilter}
                  className="rounded-xl border border-neutral-200 bg-white p-4 hover:border-neutral-400"
                >
                  <div className="text-xs font-medium uppercase text-neutral-500">
                    Pelanggan unik
                  </div>
                  <div className="mt-1 text-xl font-semibold tabular-nums">
                    {penjualan.data.sekarang.jumlahPelanggan}
                  </div>
                </Link>
                <div className="rounded-xl border border-neutral-200 bg-white p-4">
                  <div className="text-xs font-medium uppercase text-neutral-500">
                    Komisi tercatat
                  </div>
                  <div className="mt-1 text-xl font-semibold tabular-nums">
                    {penjualan.data.komisi === null
                      ? '—'
                      : formatRupiah(penjualan.data.komisi)}
                  </div>
                </div>
              </div>

              <TabelBreakdown
                title="Per barber"
                rows={penjualan.data.item.barber}
                linkBaris={(row) =>
                  linkKeRiwayat({
                    tanggalDari: applied.tanggalDari,
                    tanggalSampai: applied.tanggalSampai,
                    outletId: applied.outletId || undefined,
                    barberId: row.id,
                    status: 'selesai',
                  })
                }
              />
              <TabelBreakdown
                title="Per layanan"
                rows={penjualan.data.item.layanan}
                linkBaris={(row) =>
                  linkKeRiwayat({
                    tanggalDari: applied.tanggalDari,
                    tanggalSampai: applied.tanggalSampai,
                    outletId: applied.outletId || undefined,
                    layananId: row.id,
                    status: 'selesai',
                  })
                }
              />
              <TabelBreakdown
                title="Per produk"
                rows={penjualan.data.item.produk}
                linkBaris={(row) =>
                  linkKeRiwayat({
                    tanggalDari: applied.tanggalDari,
                    tanggalSampai: applied.tanggalSampai,
                    outletId: applied.outletId || undefined,
                    produkId: row.id,
                    status: 'selesai',
                  })
                }
              />
            </>
          )}
        </div>
      ) : null}

      {tab === 'pengeluaran' ? (
        <>
          {pengeluaran.error ? (
            <Alert tone="error">{pesanError(pengeluaran.error)}</Alert>
          ) : pengeluaran.loading ? (
            <p className="text-sm text-neutral-600">Memuat pengeluaran…</p>
          ) : pengeluaran.data.length === 0 ? (
            <EmptyState message="Tidak ada pengeluaran pada filter ini." />
          ) : (
            <TabelPengeluaran rows={pengeluaran.data} />
          )}
        </>
      ) : null}

      {tab === 'tutup' ? (
        <>
          {tutup.error ? (
            <Alert tone="error">{pesanError(tutup.error)}</Alert>
          ) : tutup.loading ? (
            <p className="text-sm text-neutral-600">Memuat tutup kas…</p>
          ) : tutup.data.length === 0 ? (
            <EmptyState message="Tidak ada tutup kas pada filter ini." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
                  <tr>
                    <th className="px-4 py-3 font-medium">Tanggal</th>
                    <th className="px-4 py-3 font-medium">Cabang</th>
                    <th className="px-4 py-3 text-right font-medium">
                      Perkiraan tunai
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Tunai dihitung
                    </th>
                    <th className="px-4 py-3 text-right font-medium">Selisih</th>
                  </tr>
                </thead>
                <tbody>
                  {tutup.data.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-neutral-100 last:border-0"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatTanggal(row.tanggal)}
                      </td>
                      <td className="px-4 py-3">{row.outlet?.nama ?? '—'}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatRupiah(row.perkiraan_tunai)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatRupiah(row.tunai_dihitung)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 tabular-nums ${kelasSelisih(row.selisih)}`}
                        >
                          {formatRupiah(row.selisih)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}

function TabelPengeluaran({
  rows,
}: {
  rows: Awaited<ReturnType<typeof muatDaftarPengeluaran>>
}) {
  const total = rows.reduce((s, r) => s + r.nominal, 0)
  return (
    <div className="space-y-3">
      <p className="text-sm text-neutral-600">
        Total pengeluaran:{' '}
        <span className="font-semibold tabular-nums">{formatRupiah(total)}</span>
      </p>
      <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
            <tr>
              <th className="px-4 py-3 font-medium">Tanggal</th>
              <th className="px-4 py-3 font-medium">Cabang</th>
              <th className="px-4 py-3 font-medium">Kategori</th>
              <th className="px-4 py-3 text-right font-medium">Nominal</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-neutral-100 last:border-0"
              >
                <td className="px-4 py-3 whitespace-nowrap">
                  {formatTanggal(row.tanggal)}
                </td>
                <td className="px-4 py-3">{row.outlet?.nama ?? '—'}</td>
                <td className="px-4 py-3">{row.kategori}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatRupiah(row.nominal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}