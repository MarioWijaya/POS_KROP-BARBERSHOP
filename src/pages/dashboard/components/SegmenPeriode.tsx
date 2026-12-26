import type { PeriodeDashboard } from '../../../lib/ringkasan'

const OPSI: { id: PeriodeDashboard; label: string }[] = [
  { id: 'hari', label: 'Hari Ini' },
  { id: '7', label: '7 Hari' },
  { id: '30', label: '30 Hari' },
]

type Props = {
  value: PeriodeDashboard
  onChange: (next: PeriodeDashboard) => void
}

export function SegmenPeriode({ value, onChange }: Props) {
  return (
    <div
      data-ui="period"
      className="dashboard-period inline-flex h-[34px] items-center rounded-full border border-[#eaecef] bg-white p-0.5"
      role="group"
      aria-label="Periode laporan"
    >
      {OPSI.map((op) => {
        const active = op.id === value
        return (
          <button
            key={op.id}
            type="button"
            onClick={() => onChange(op.id)}
            className={[
              'h-[28px] rounded-full px-3 text-[12px] font-semibold leading-[17px] transition-colors',
              active
                ? 'bg-[#171717] text-white'
                : 'text-neutral-600 hover:text-[#171717]',
            ].join(' ')}
          >
            {op.label}
          </button>
        )
      })}
    </div>
  )
}