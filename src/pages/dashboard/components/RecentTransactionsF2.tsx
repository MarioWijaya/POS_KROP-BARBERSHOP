import { Link } from 'react-router-dom'
import { formatRupiahF2, formatJam } from '../../../lib/format'
import type { RingkasanDashboard } from '../../../lib/ringkasan'
import { LABEL_METODE } from '../../../lib/riwayat'

type Tx = RingkasanDashboard['aktivitas'][number]

type Props = {
  rows: Tx[]
  linkSemua: string
  jumlahHariIni: number
  rataRata: number
}

function labelStatus(status: Tx['status']): string {
  if (status === 'selesai') return 'Lunas'
  if (status === 'dibatalkan') return 'Batal'
  return status
}

export function RecentTransactionsF2({
  rows,
  linkSemua,
  jumlahHariIni,
  rataRata,
}: Props) {
  const preview = rows.slice(0, 3)

  return (
    <section data-ui="transactions" className="panel transactions">
      <header className="flex h-[43px] items-center justify-between border-b border-[#eaecef] px-4">
        <div className="min-w-0 text-[12px] leading-[17px] text-neutral-600">
          <span className="font-semibold uppercase tracking-wide text-neutral-500">
            Transaksi terbaru
          </span>
          <span className="text-neutral-400"> · </span>
          {jumlahHariIni} transaksi hari ini
          <span className="text-neutral-400"> · </span>
          Avg {formatRupiahF2(rataRata)}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/tutup-kas"
            className="rounded-lg border border-[#d4d4d4] px-3 py-1 text-[12px] font-semibold text-[#171717] hover:bg-[#f7f8fa]"
          >
            Tutup Kas
          </Link>
          <Link
            to={linkSemua}
            className="rounded-lg border border-[#d4d4d4] px-3 py-1 text-[12px] font-semibold text-[#171717] hover:bg-[#f7f8fa]"
          >
            Lihat Semua
          </Link>
        </div>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-[12px] leading-[17px]">
          <thead>
            <tr className="border-b border-[#eaecef] text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
              <th className="px-4 py-2 font-semibold">ID</th>
              <th className="px-4 py-2 font-semibold">Layanan / Produk</th>
              <th className="px-4 py-2 font-semibold">Waktu</th>
              <th className="px-4 py-2 font-semibold">Pelanggan &amp; Barber</th>
              <th className="px-4 py-2 font-semibold">Metode</th>
              <th className="px-4 py-2 text-right font-semibold">Total</th>
              <th className="px-4 py-2 font-semibold">Status</th>
              <th className="px-4 py-2 text-right font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {preview.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-6 text-center text-neutral-500"
                >
                  Belum ada transaksi pada periode ini.
                </td>
              </tr>
            ) : (
              preview.map((tx) => (
                <tr
                  key={tx.id}
                  className="h-[41px] border-b border-[#eaecef] last:border-0"
                >
                  <td className="px-4 font-semibold text-[#171717]">
                    #{tx.kode}
                  </td>
                  <td
                    className="max-w-[16rem] truncate px-4 text-neutral-600"
                    title={tx.layananProduk}
                  >
                    {tx.layananProduk}
                  </td>
                  <td className="whitespace-nowrap px-4 text-neutral-600">
                    {formatJam(tx.waktu)}
                  </td>
                  <td className="max-w-[14rem] px-4 text-neutral-600">
                    <div className="truncate" title={tx.pelangganNama}>
                      {tx.pelangganNama}
                    </div>
                    <div
                      className="truncate text-[11px] text-neutral-500"
                      title={tx.barberNama}
                    >
                      {tx.barberNama}
                    </div>
                  </td>
                  <td className="px-4">
                    <span className="rounded-md border border-[#eaecef] px-2 py-0.5 text-[11px] font-medium capitalize">
                      {LABEL_METODE[tx.metode_bayar]}
                    </span>
                  </td>
                  <td className="px-4 text-right font-bold tabular-nums text-[#171717]">
                    {formatRupiahF2(tx.total)}
                  </td>
                  <td className="px-4">
                    <span
                      className={
                        tx.status === 'selesai'
                          ? 'text-[11px] font-semibold text-[#166534]'
                          : 'text-[11px] font-semibold text-neutral-600'
                      }
                    >
                      {labelStatus(tx.status)}
                    </span>
                  </td>
                  <td className="px-4 text-right">
                    <Link
                      to={`/riwayat?tanggalDari=${tx.tanggal}&tanggalSampai=${tx.tanggal}&detail=${tx.id}`}
                      className="inline-flex rounded-lg border border-[#d4d4d4] px-2.5 py-1 text-[11px] font-semibold text-[#171717] hover:bg-[#f7f8fa]"
                    >
                      Detail
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}