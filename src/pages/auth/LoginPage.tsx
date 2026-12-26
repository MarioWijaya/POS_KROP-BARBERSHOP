import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../auth/useAuth'
import { BrandLogo } from '../../components/brand/BrandLogo'
import { PrimaryButton } from '../../components/ui/PrimaryButton'

export function LoginPage() {
  const { session, status, peran } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: { pathname?: string } } | null)?.from
    ?.pathname

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberDevice, setRememberDevice] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [resetSent, setResetSent] = useState(false)

  if (session && status === 'ready' && peran) {
    return <Navigate to={from ?? '/dashboard'} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    setResetSent(false)
    setSubmitting(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setSubmitting(false)
    if (error) {
      setFormError(error.message)
      return
    }
    if (rememberDevice) {
      localStorage.setItem('krop-remember-device', '1')
    } else {
      localStorage.removeItem('krop-remember-device')
    }
  }

  async function lupaKataSandi() {
    setFormError(null)
    setResetSent(false)
    const trimmed = email.trim()
    if (!trimmed) {
      setFormError('Isi email atau username terlebih dahulu untuk reset kata sandi.')
      return
    }
    const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
      redirectTo: `${window.location.origin}/login`,
    })
    if (error) {
      setFormError(error.message)
      return
    }
    setResetSent(true)
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-krop-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <BrandLogo variant="combined" className="h-14" />
          <h1 className="mt-6 text-2xl font-bold text-krop-ink">Masuk ke POS</h1>
          <p className="mt-2 text-sm text-neutral-500">
            Masuk dengan akun pemilik atau kasir.
          </p>
        </div>

        <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-medium text-neutral-700">
            Email atau Username
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              placeholder="mario@kropbarbershop.id"
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-neutral-200 px-3 py-3 text-base outline-none transition focus:border-krop-ink focus:ring-2 focus:ring-krop-ink/20"
            />
          </label>
          <label className="block text-sm font-medium text-neutral-700">
            Kata Sandi
            <div className="relative mt-1.5">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                placeholder="Masukkan kata sandi"
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 px-3 py-3 pr-11 text-base outline-none transition focus:border-krop-ink focus:ring-2 focus:ring-krop-ink/20"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </label>
          <div className="flex items-center justify-between gap-2 text-sm">
            <label className="flex cursor-pointer items-center gap-2 text-neutral-600">
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                className="rounded border-neutral-300"
              />
              Ingat perangkat ini
            </label>
            <button
              type="button"
              onClick={() => void lupaKataSandi()}
              className="font-medium text-krop-ink underline-offset-2 hover:underline"
            >
              Lupa kata sandi?
            </button>
          </div>
          {resetSent ? (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
              Tautan reset kata sandi dikirim ke email Anda.
            </p>
          ) : null}
          {formError ? (
            <p
              className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800"
              role="alert"
            >
              {formError}
            </p>
          ) : null}
          <PrimaryButton
            type="submit"
            fullWidth
            disabled={submitting || status === 'loading'}
            className="mt-2"
          >
            {submitting ? 'Memproses…' : 'Masuk →'}
          </PrimaryButton>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-600">
          Belum punya akun?{' '}
          <Link to="/daftar" className="font-semibold text-krop-ink underline">
            Daftar Akun POS
          </Link>
        </p>

        <footer className="mt-10 flex flex-col items-center justify-center gap-1 border-t border-neutral-100 pt-6 text-xs text-neutral-500">
          <span className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-krop-accent" />
            KROP Barbershop · Sistem POS
          </span>
          <span>v2.4</span>
        </footer>
      </div>
    </div>
  )
}