import type { ReactNode } from 'react'
import { useAuth } from './useAuth'
import type { Peran } from './types'
import { ForbiddenPage } from '../pages/auth/ForbiddenPage'
import { BarberBlockedPage } from '../pages/auth/BarberBlockedPage'
import { AuthErrorPage } from '../pages/auth/AuthErrorPage'

export function RequireAplikasi({ children }: { children: ReactNode }) {
  const { status, error, peran } = useAuth()

  if (status === 'loading') {
    return (
      <div className="flex min-h-svh items-center justify-center bg-neutral-50 text-sm text-neutral-600">
        Memuat profil…
      </div>
    )
  }

  if (status === 'error') {
    return <AuthErrorPage message={error} />
  }

  if (peran === 'barber') {
    return <BarberBlockedPage />
  }

  if (!peran) {
    return (
      <AuthErrorPage message="Peran akun tidak ditemukan. Hubungi pemilik." />
    )
  }

  return <>{children}</>
}

type Props = {
  allowed: Peran[]
  children: ReactNode
}

export function RequirePeran({ allowed, children }: Props) {
  const { peran, status } = useAuth()

  if (status !== 'ready' || !peran) {
    return null
  }

  if (!allowed.includes(peran)) {
    return <ForbiddenPage />
  }

  return <>{children}</>
}
