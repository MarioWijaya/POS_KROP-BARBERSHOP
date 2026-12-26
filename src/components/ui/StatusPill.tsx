type Variant = 'success' | 'warning' | 'danger' | 'neutral'

const styles: Record<Variant, string> = {
  success: 'bg-krop-accent-soft text-krop-accent',
  warning: 'bg-amber-100 text-amber-900',
  danger: 'bg-red-100 text-red-900',
  neutral: 'bg-neutral-100 text-neutral-700',
}

type Props = {
  label: string
  variant?: Variant
}

export function StatusPill({ label, variant = 'neutral' }: Props) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[variant]}`}
    >
      {label}
    </span>
  )
}