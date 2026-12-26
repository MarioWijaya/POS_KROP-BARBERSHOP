import type { ReactNode } from 'react'

type Props = {
  title: string
  amount: string
  note: ReactNode
  accessory?: ReactNode
  primary?: boolean
  dataUi: 'revenue' | 'commission' | 'cash'
}

export function MetricCard({
  title,
  amount,
  note,
  accessory,
  primary,
  dataUi,
}: Props) {
  return (
    <article
      data-ui={dataUi}
      className={`panel ${primary ? 'revenue' : ''}`}
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <h2
          className={`m-0 text-[11px] font-medium uppercase leading-4 tracking-wide ${
            primary ? 'text-neutral-400' : 'text-neutral-500'
          }`}
        >
          {title}
        </h2>
        {accessory}
      </div>
      <strong
        data-ui="amount"
        className={`self-end whitespace-nowrap text-[28px] font-bold leading-[34px] tabular-nums tracking-tight ${
          primary ? 'text-white' : 'text-krop-ink'
        }`}
      >
        {amount}
      </strong>
      <div
        className={`min-w-0 pt-1 text-[12px] leading-[17px] ${
          primary ? 'text-neutral-400' : 'text-neutral-600'
        }`}
      >
        {note}
      </div>
    </article>
  )
}