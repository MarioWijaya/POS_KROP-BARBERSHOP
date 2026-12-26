import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from './useAuth'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, status } = useAuth()
  const location = useLocation()

  if (status === 'loading' && !session) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-neutral-50 text-sm text-neutral-600">
        Memuat sesi…
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}
