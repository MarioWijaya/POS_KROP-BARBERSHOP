import { useAuth } from '../../auth/useAuth'

export function BarberBlockedPage() {
  const { signOut } = useAuth()

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-neutral-50 px-4 text-center">
      <h1 className="text-xl font-semibold text-neutral-900">Login barber — Fase 1</h1>
      <p className="max-w-md text-sm text-neutral-600">
        Akses mandiri untuk barber belum tersedia. Komisi barber dikelola lewat
        pemilik pada menu Payroll & Komisi.
      </p>
      <button
        type="button"
        onClick={() => void signOut()}
        className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
      >
        Keluar
      </button>
    </div>
  )
}
