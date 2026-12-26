import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Props = {
  label: string
  value: string
  sub?: ReactNode
  to?: string
  variant?: 'light' | 'dark'
  footnote?: string
}

export function KpiCard({
  label,
  value,
  sub,
  to,
  variant = 'light',
  footnote,
}: Props) {
  const dark = variant === 'dark'
  const inner = (
    <>
      <div
        className={`text-[11px] font-semibold uppercase tracking-wider ${
          dark ? 'text-neutral-400' : 'text-neutral-500'
        }`}
      >
        {label}
      </div>
      <div
        className={`mt-2 text-3xl font-bold tabular-nums tracking-tight ${
          dark ? 'text-white' : 'text-krop-ink'
        }`}
      >
        {value}
      </div>
      {sub ? (
        <div className={`mt-2 text-xs ${dark ? 'text-krop-accent-soft' : 'text-krop-accent'}`}>
          {sub}
        </div>
      ) : null}
      {footnote ? (
        <p className={`mt-2 text-xs ${dark ? 'text-neutral-400' : 'text-neutral-500'}`}>
          {footnote}
        </p>
      ) : null}
      {to ? (
        <span
          className={`mt-3 inline-block text-xs font-medium ${
            dark ? 'text-neutral-300 hover:text-white' : 'text-neutral-600 hover:text-krop-ink'
          }`}
        >
          Lihat transaksi →
        </span>
      ) : null}
    </>
  )

  const className = `flex min-h-[7.5rem] flex-col justify-center rounded-2xl border p-5 transition ${
    dark
      ? 'border-neutral-800 bg-krop-ink hover:border-neutral-600'
      : 'border-neutral-200 bg-white hover:border-neutral-400 hover:shadow-sm'
  }`

  if (to) {
    return (
      <Link to={to} className={className}>
        {inner}
      </Link>
    )
  }
  return <div className={className}>{inner}</div>
}