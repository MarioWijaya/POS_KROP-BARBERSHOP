import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert } from '../../components/ui/Alert'
import {
  TablePagination,
  gunakanPotonganHalaman,
} from '../../components/ui/TablePagination'
import { pesanError } from '../../lib/errors'
import { formatRupiah, hariIniWita } from '../../lib/format'
import { cariAturanBerlaku, formatAturanKomisi } from '../../lib/komisi'
import {
  muatAturanKomisi,
  muatRekapKomisiBarber,
  rentangPeriodeKomisi,
  type PeriodeKomisiRingkas,
  type RekapKomisiBarberRow,
} from '../../lib/payroll'
import type { Database } from '../../types/database'

type Outlet = Database['public']['Tables']['outlet']['Row']

type Props = {
  outlet: Outlet[]
  onBukaAtur: () => void
  onBukaBayar: () => void
}

const SEGMEN: { id: PeriodeKomisiRingkas; label: string }[] = [
  { id: 'hari', label: 'Hari ini' },
  { id: 'minggu', label: 'Minggu ini' },
  { id: 'bulan', label: 'Bulan ini' },
]

export function KomisiTab({ outlet, onBukaAtur, onBukaBayar }: Props) {
  const [outletId, setOutletId] = useState(outlet[0]?.id ?? '')
  const [periode, setPeriode] = useState<PeriodeKomisiRingkas>('hari')
  const [baris, setBaris] = useState<RekapKomisiBarberRow[]>([])
  const [teksDefault, setTeksDefault] = useState('Belum diatur')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [halamanBarber, setHalamanBarber] = useState(1)
  const perBarber = 8

  const rentang = useMemo(
    () => rentangPeriodeKomisi(periode, hariIniWita()),
    [periode],
  )

  const muat = useCallback(async () => {
    if (!outletId) return
    setLoading(true)
    setError(null)
    try {
      const today = hariIniWita()
      const [rows, aturan] = await Promise.all([
        muatRekapKomisiBarber({
          outletId,
          dari: rentang.dari,
          sampai: rentang.sampai,
        }),
        muatAturanKomisi(),
      ])
      setBaris(rows)
      const def = cariAturanBerlaku(aturan, 'layanan', '', today)
      setTeksDefault(def ? formatAturanKomisi(def, 'kepala') : 'Belum diatur')
    } catch (err) {
      setError(pesanError(err))
    } finally {
      setLoading(false)
    }
  }, [outletId, rentang.dari, rentang.sampai])

  useEffect(() => {
    void muat()
  }, [muat])

  const totalKomisi = baris.reduce((s, r) => s + r.total_komisi, 0)
  const totalLayanan = baris.reduce((s, r) => s + r.jumlah_layanan, 0)
  const totalOmzet = baris.reduce((s, r) => s + r.omzet, 0)
  const jumlahBarber = baris.length
  const rataBarber =
    jumlahBarber > 0 ? Math.round(totalKomisi / jumlahBarber) : 0

  const namaOutlet = outlet.find((o) => o.id === outletId)?.nama ?? 'Cabang'

  const barberHalaman = gunakanPotonganHalaman(baris, halamanBarber, perBarber)

  useEffect(() => {
    setHalamanBarber(1)
  }, [baris.length, periode, outletId])

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#171717]">Komisi</h2>
          <p className="mt-0.5 text-sm text-neutral-600">
            Default {teksDefault} · per barber bisa beda
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onBukaBayar}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
          >
            Riwayat bayar
          </button>
          <button
            type="button"
            onClick={onBukaAtur}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
          >
            Atur rate
          </button>
          <button
            type="button"
            onClick={onBukaBayar}
            className="rounded-lg bg-[#171717] px-3 py-1.5 text-xs font-semibold text-white"
          >
            Bayar komisi
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="font-medium text-neutral-600">Cabang</span>
          <select
            value={outletId}
            onChange={(e) => setOutletId(e.target.value)}
            className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm"
          >
            {outlet.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nama}
              </option>
            ))}
          </select>
        </label>
        <div
          className="inline-flex h-[34px] items-center rounded-full border border-[#eaecef] bg-white p-0.5"
          role="group"
          aria-label="Periode komisi"
        >
          {SEGMEN.map((op) => (
            <button
              key={op.id}
              type="button"
              onClick={() => setPeriode(op.id)}
              className={[
                'h-[28px] rounded-full px-3 text-[12px] font-semibold transition-colors',
                periode === op.id
                  ? 'bg-[#171717] text-white'
                  : 'text-neutral-600 hover:text-[#171717]',
              ].join(' ')}
            >
              {op.label}
            </button>
          ))}
        </div>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label={`Total komisi · ${rentang.label}`}
          utama={formatRupiah(totalKomisi)}
          bawah={`${jumlahBarber} barber · ${totalLayanan} layanan`}
        />
        <Kpi
          label="Layanan dikerjakan"
          utama={`${totalLayanan} layanan`}
          bawah="Dasar perhitungan komisi"
        />
        <Kpi
          label="Rata-rata / barber"
          utama={formatRupiah(rataBarber)}
          bawah={rentang.label}
        />
        <Kpi
          label="Komisi default"
          utama={teksDefault}
          bawah="Default outlet · per barber bisa beda"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#eaecef] bg-white">
        <div className="border-b border-[#eaecef] px-4 py-3">
          <h3 className="text-sm font-semibold text-[#171717]">
            Per barber · {rentang.label}
          </h3>
          <p className="text-xs text-neutral-500">{namaOutlet}</p>
        </div>
        {loading ? (
          <p className="px-4 py-8 text-sm text-neutral-500">Memuat…</p>
        ) : baris.length === 0 ? (
          <p className="px-4 py-8 text-sm text-neutral-500">
            Belum ada komisi tercatat pada periode ini.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-y border-[#eaecef] bg-[#fafafa] text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
                  <tr>
                    <th className="px-4 py-3">Barber</th>
                    <th className="px-4 py-3 text-right">Layanan</th>
                    <th className="px-4 py-3 text-right">Omzet</th>
                    <th className="px-4 py-3 text-right">Komisi layanan</th>
                    <th className="px-4 py-3 text-right">Komisi produk</th>
                    <th className="px-4 py-3 text-right">Total komisi</th>
                  </tr>
                </thead>
                <tbody>
                  {barberHalaman.potongan.map((row) => (
                    <tr
                      key={row.barber_id}
                      className="border-b border-[#f1f1f1] last:border-0"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#171717] text-xs font-bold text-white">
                            {inisial(row.nama)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-[#171717]">
                              {row.nama}
                            </p>
                            {row.kontak ? (
                              <p className="text-xs text-neutral-500">
                                {row.kontak}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {row.jumlah_layanan}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatRupiah(row.omzet)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-neutral-600">
                        {formatRupiah(row.komisi_layanan)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-neutral-600">
                        {formatRupiah(row.komisi_produk)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {formatRupiah(row.total_komisi)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {baris.length > perBarber ? (
              <TablePagination
                halaman={barberHalaman.halamanAktif}
                totalHalaman={barberHalaman.totalHalaman}
                totalItem={baris.length}
                perHalaman={perBarber}
                onHalaman={setHalamanBarber}
                labelItem="barber"
              />
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eaecef] bg-[#fafafa] px-4 py-3 text-sm">
              <span className="font-medium text-neutral-700">
                Total komisi {rentang.label}
              </span>
              <span className="tabular-nums text-neutral-600">
                Omzet {formatRupiah(totalOmzet)}
              </span>
              <span className="font-bold tabular-nums text-[#171717]">
                {formatRupiah(totalKomisi)}
              </span>
            </div>
          </>
        )}
      </section>

      <p className="text-xs text-neutral-500">
        Komisi dihitung otomatis dari layanan dan produk yang diselesaikan tiap
        barber. Mereka lihat angka yang sama di HP.
      </p>
    </div>
  )
}

function inisial(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return (parts[0]![0]! + parts[1]![0]!).toUpperCase()
}

function Kpi({
  label,
  utama,
  bawah,
}: {
  label: string
  utama: string
  bawah: string
}) {
  return (
    <div className="rounded-2xl border border-[#eaecef] bg-white px-4 py-4">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
        {label}
      </p>
      <p className="mt-1 text-xl font-bold tabular-nums text-[#171717]">{utama}</p>
      <p className="mt-0.5 text-xs text-neutral-500">{bawah}</p>
    </div>
  )
}
