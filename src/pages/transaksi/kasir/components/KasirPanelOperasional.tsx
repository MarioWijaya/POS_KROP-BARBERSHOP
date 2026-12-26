import { CalendarClock, Users } from 'lucide-react'
import { Separator } from '@/components/ui/separator'

type Props = {
  className?: string
}

/** Kolom kiri mockup UI (booking/antrian) — data integrasi menyusul PRD. */
export function KasirPanelOperasional({ className = '' }: Props) {
  return (
    <aside
      className={`flex w-[220px] shrink-0 flex-col gap-4 rounded-2xl border border-krop-line bg-white p-4 ${className}`}
    >
      <section>
        <div className="mb-2 flex items-center gap-2 text-krop-ink">
          <CalendarClock className="h-4 w-4 text-krop-muted" aria-hidden />
          <h2 className="text-xs font-bold uppercase tracking-wide">Booking Hari ini</h2>
        </div>
        <p className="text-xs leading-relaxed text-krop-muted">
          Belum ada booking terjadwal untuk outlet ini.
        </p>
      </section>

      <Separator />

      <section className="min-h-0 flex-1">
        <div className="mb-2 flex items-center gap-2 text-krop-ink">
          <Users className="h-4 w-4 text-krop-muted" aria-hidden />
          <h2 className="text-xs font-bold uppercase tracking-wide">Antrian</h2>
        </div>
        <p className="text-xs leading-relaxed text-krop-muted">
          Tidak ada pelanggan dalam antrian.
        </p>
      </section>
    </aside>
  )
}