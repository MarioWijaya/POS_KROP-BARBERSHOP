import { useAuth } from '../../auth/useAuth'

export function AuthErrorPage({ message }: { message?: string | null }) {
  const { error, signOut, refreshProfile } = useAuth()
  const text = message ?? error ?? 'Terjadi kesalahan autentikasi.'

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-neutral-50 px-4 text-center">
      <h1 className="text-xl font-semibold text-neutral-900">Gagal memuat akun</h1>
      <p className="max-w-md text-sm text-neutral-600">{text}</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => void refreshProfile()}
          className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium"
        >
          Coba lagi
        </button>
        <button
          type="button"
          onClick={() => void signOut()}
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
        >
          Keluar
        </button>
      </div>
    </div>
  )
}
