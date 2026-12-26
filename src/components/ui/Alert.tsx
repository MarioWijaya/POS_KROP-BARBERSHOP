import type { ReactNode } from 'react'

type Props = {
  tone?: 'error' | 'info' | 'success'
  children: ReactNode
}

const tones: Record<string, string> = {
  error: 'bg-red-50 text-red-700 border-red-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
}

export function Alert({ tone = 'info', children }: Props) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-lg border px-3 py-2 text-sm ${tones[tone]}`}
    >
      {children}
    </div>
  )
}
