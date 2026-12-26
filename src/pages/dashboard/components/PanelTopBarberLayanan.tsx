import { formatRupiahF2 } from '../../../lib/format'
import type { BarisBreakdown } from '../../../lib/ringkasan'

type Props = {
  barber: BarisBreakdown[]
  layanan: BarisBreakdown[]
}

function inisial(nama: string): string {
  const p = nama.trim().split(/\s+/)
  if (p.length >= 2) return (p[0][0] + p[1][0]).toUpperCase()
  return nama.slice(0, 2).toUpperCase()
}

function BarisBarber({ baris, max }: { baris: BarisBreakdown; max: number }) {
  const pct = max > 0 ? Math.round((baris.nilai / max) * 100) : 0
  return (
    <div className="rounded-xl border border-[#eaecef] px-3 py-2">
      <div className="flex items-start gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3f4f6] text-[11px] font-bold text-[#171717]">
          {inisial(baris.nama)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="m-0 truncate text-[12px] font-semibold text-[#171717]">
              {baris.nama}
            </p>
            <span className="shrink-0 text-[12px] font-bold tabular-nums text-[#171717]">
              {formatRupiahF2(baris.nilai)}
            </span>
          </div>
          <p className="m-0 mt-0.5 text-[11px] text-neutral-500">
            {baris.qty} kepala
          </p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-neutral-100">
            <div
              className="h-full rounded-full bg-[#166534]"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export function PanelTopBarberLayanan({ barber, layanan }: Props) {
  const topBarber = barber.slice(0, 2)
  const topLayanan = layanan.slice(0, 3)
  const maxBarber = Math.max(1, ...topBarber.map((b) => b.nilai))

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="m-0 text-[18px] font-semibold leading-6 text-[#171717]">
          Top Barber &amp; Layanan
        </h2>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
          Komisi
        </span>
      </div>

      {topBarber.length === 0 ? (
        <p className="text-sm text-neutral-500">Belum ada data barber.</p>
      ) : (
        <div className="space-y-2">
          {topBarber.map((b) => (
            <BarisBarber key={b.id} baris={b} max={maxBarber} />
          ))}
        </div>
      )}

      <div className="my-3 border-t border-[#eaecef]" />

      <p className="m-0 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
        Layanan &amp; produk terlaris
      </p>
      <p className="m-0 mb-2 text-[10px] uppercase tracking-wide text-neutral-400">
        Terjual
      </p>
      {topLayanan.length === 0 ? (
        <p className="text-sm text-neutral-500">Belum ada data.</p>
      ) : (
        <ul className="m-0 list-none space-y-2 p-0">
          {topLayanan.map((l) => (
            <li
              key={l.id}
              className="flex items-center justify-between gap-2 text-[12px] leading-[17px]"
            >
              <span className="truncate text-neutral-700">{l.nama}</span>
              <span className="shrink-0 font-semibold tabular-nums text-[#171717]">
                {l.qty}x
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
