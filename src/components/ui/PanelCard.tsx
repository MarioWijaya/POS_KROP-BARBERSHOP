import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  className?: string
  padding?: boolean
}

/** Kartu putih standar (UI/UX doc §4.3). */
export function PanelCard({
  children,
  className = '',
  padding = true,
}: Props) {
  return (
    <div
      className={[
        'overflow-hidden rounded-2xl border border-neutral-200 bg-white',
        padding ? 'p-5' : '',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  )
}