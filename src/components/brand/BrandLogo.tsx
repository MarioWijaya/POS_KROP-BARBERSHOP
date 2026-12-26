type Props = {
  variant?: 'mark' | 'combined'
  className?: string
}

/** Aset resmi KROP — file di /public dari branding pemilik. */
export function BrandLogo({ variant = 'mark', className = '' }: Props) {
  const src =
    variant === 'combined' ? '/krop-logo-light.png' : '/krop-mark.png'
  const alt = variant === 'combined' ? 'KROP Barbershop' : 'KROP'

  return (
    <img
      src={src}
      alt={alt}
      className={`h-10 w-auto object-contain ${className}`}
      width={120}
      height={40}
      loading="eager"
    />
  )
}