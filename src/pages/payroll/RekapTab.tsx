import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../components/ui/Alert'
import { EmptyState } from '../../components/ui/EmptyState'
import { pesanError } from '../../lib/errors'
import {
  formatRupiah,
  formatTanggal,
  hariIniWita,
} from '../../lib/format'
import {
  LABEL_STATUS_PEMBAYARAN,
  bulanKePeriode,
  linkRiwayatDariPayroll,
  labelBulan,
  muatRekapPayroll,
  periodeKeBulan,
  siapkanPembayaran,
  tandaiDibayar,
  teksRekapWhatsApp,
  validasiOutletPeriode,
  type RekapPayrollRow,
} from '../../lib/payroll'
import type { Database } from '../../types/database'

type Outlet = Database['public']['Tables']['outlet']['Row']

type Props = {
  outlet: Outlet[]
}

export function RekapTab({ outlet }: Props) {
  const [outletId, setOutletId] = useState(outlet[0]?.id ?? '')
  const [bulan, setBulan] = useState(() => periodeKeBulan(`${hariIniWita().slice(0, 8)}01`))
  const periode = useMemo(() => bulanKePeriode(bulan), [bulan])

  const [baris, setBaris] = useState<RekapPayrollRow[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aksiBarber, setAksiBarber] = useState<string | null>(null)

  const filterInvalid = useMemo(
    () => validasiOutletPeriode(outletId, periode),
    [outletId, periode],
  )

  const namaOutlet = outlet.find((o) => o.id === outletId)?.nama ?? 'Cabang'

  const muatRekap = useCallback(async () => {
    const validasi = validasiOutletPeriode(outletId, periode)
    if (validasi) {
      setError(validasi)
      return
    }
    setLoading(true)
    setError(null)
    try {
      await siapkanPembayaran(outletId, periode)
      const data = await muatRekapPayroll(outletId, periode)
      setBaris(data)
    } catch (err) {
      setError(pesanError(err))
    } finally {
      setLoading(false)
    }
  }, [outletId, periode])

  async function handleTandai(barberId: string) {
    setAksiBarber(barberId)
    setError(null)
    try {
      await tandaiDibayar(barberId, periode)
      const data = await muatRekapPayroll(outletId, periode)
      setBaris(data)
    } catch (err) {
      setError(pesanError(err))
    } finally {
      setAksiBarber(null)
    }
  }

  function handleBagikan() {
    if (baris.length === 0) return
    const text = teksRekapWhatsApp(namaOutlet, periode, baris)
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="space-y-4">
      <form
        className="grid gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault()
          void muatRekap()
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Cabang</span>
          <select
            value={outletId}
            onChange={(e) => setOutletId(e.target.value)}
            className="rounded-lg border border-neutral-300 px-3 py-2"
          >
            {outlet.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nama}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Periode</span>
          <input
            type="month"
            value={bulan}
            onChange={(e) => setBulan(e.target.value)}
            className="rounded-lg border border-neutral-300 px-3 py-2"
          />
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading || Boolean(filterInvalid)}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {loading ? 'Memuat…' : 'Muat rekap'}
          </button>
        </div>
      </form>

      {filterInvalid ? <Alert tone="error">{filterInvalid}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <p className="text-xs text-neutral-500">
        Rekap dihitung di database (`fn_siapkan_pembayaran`, `fn_rekap_payroll`).
        Komisi mengikuti nilai terkunci per transaksi — bukan dihitung ulang di
        browser.
      </p>

      {baris.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleBagikan}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium"
          >
            Bagikan via WhatsApp
          </button>
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Memuat rekap…</p>
      ) : baris.length === 0 ? (
        <EmptyState message="Pilih cabang dan periode, lalu muat rekap." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-600">
              <tr>
                <th className="px-3 py-2.5">Barber</th>
                <th className="px-3 py-2.5 text-right">Gaji pokok</th>
                <th className="px-3 py-2.5 text-right">Komisi layanan</th>
                <th className="px-3 py-2.5 text-right">Komisi produk</th>
                <th className="px-3 py-2.5 text-right">Total</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {baris.map((row) => {
                const linkProps = {
                  barberId: row.barber_id,
                  outletId,
                  periode,
                }
                const keRiwayat = linkRiwayatDariPayroll(linkProps)
                return (
                  <tr key={row.barber_id} className="border-b border-neutral-100">
                    <td className="px-3 py-2.5 font-medium text-neutral-900">
                      {row.nama}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {formatRupiah(row.gaji_pokok)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <Link
                        to={keRiwayat}
                        className="text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                      >
                        {formatRupiah(row.komisi_layanan)}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <Link
                        to={keRiwayat}
                        className="text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                      >
                        {formatRupiah(row.komisi_produk)}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-medium">
                      <Link
                        to={keRiwayat}
                        className="text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                      >
                        {formatRupiah(row.total)}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={
                          row.status === 'dibayar'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }
                      >
                        {LABEL_STATUS_PEMBAYARAN[row.status]}
                        {row.tanggal_bayar ? (
                          <span className="block text-xs text-neutral-500">
                            {formatTanggal(row.tanggal_bayar)}
                          </span>
                        ) : null}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      {row.status === 'belum_dibayar' ? (
                        <button
                          type="button"
                          disabled={aksiBarber === row.barber_id}
                          onClick={() => void handleTandai(row.barber_id)}
                          className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                        >
                          {aksiBarber === row.barber_id
                            ? 'Menyimpan…'
                            : 'Tandai dibayar'}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="border-t border-neutral-100 px-3 py-2 text-xs text-neutral-500">
            Periode {labelBulan(periode)} · nominal komisi bisa diklik ke
            Riwayat transaksi penyusun (Prinsip P4).
          </p>
        </div>
      )}
    </div>
  )
}