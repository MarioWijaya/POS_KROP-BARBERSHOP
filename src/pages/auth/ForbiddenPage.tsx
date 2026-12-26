import { Link } from 'react-router-dom'

export function ForbiddenPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold text-neutral-900">Tidak diizinkan</h1>
      <p className="text-sm text-neutral-600">
        Akun Anda tidak memiliki akses ke halaman ini.
      </p>
      <Link
        to="/dashboard"
        className="mx-auto rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
      >
        Kembali ke Dashboard
      </Link>
    </div>
  )
}
