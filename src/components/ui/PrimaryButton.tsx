import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  fullWidth?: boolean
}

export function PrimaryButton({
  className = '',
  fullWidth,
  type = 'button',
  children,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={[
        'rounded-xl bg-krop-ink px-4 py-3 text-sm font-semibold text-white',
        'hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50',
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  )
}