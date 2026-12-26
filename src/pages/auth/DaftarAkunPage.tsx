import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../auth/useAuth'
import { BrandLogo } from '../../components/brand/BrandLogo'
import { PrimaryButton } from '../../components/ui/PrimaryButton'

export function DaftarAkunPage() {
  const { session, status, peran } = useAuth()

  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [namaUsaha, setNamaUsaha] = useState('')
  const [password, setPassword] = useState('')
  const [konfirmasi, setKonfirmasi] = useState('')
  const [setujuSyarat, setSetujuSyarat] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showKonfirmasi, setShowKonfirmasi] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [sukses, setSukses] = useState(false)

  if (session && status === 'ready' && peran) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    if (password.length < 8) {
      setFormError('Kata sandi minimal 8 karakter.')
      return
    }
    if (password !== konfirmasi) {
      setFormError('Konfirmasi kata sandi tidak cocok.')
      return
    }
    if (!setujuSyarat) {
      setFormError('Anda harus menyetujui Syarat & Ketentuan.')
      return
    }
    setSubmitting(true)
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          nama: nama.trim(),
          nama_usaha: namaUsaha.trim(),
        },
      },
    })
    setSubmitting(false)
    if (error) {
      setFormError(error.message)
      return
    }
    setSukses(true)
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-krop-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <BrandLogo variant="combined" className="h-14" />
          <h1 className="mt-6 text-2xl font-bold text-krop-ink">Daftar Akun POS</h1>
          <p className="mt-2 text-sm text-neutral-500">
            Buat akun baru untuk mulai kelola barbershop Anda.
          </p>
        </div>

        {sukses ? (
          <div className="mt-8 space-y-4 text-center text-sm text-neutral-600">
            <p>
              Pendaftaran dikirim. Periksa email untuk verifikasi, lalu masuk dengan akun
              Anda.
            </p>
            <Link
              to="/login"
              className="inline-block font-semibold text-krop-ink underline"
            >
              Masuk di sini
            </Link>
          </div>
        ) : (
          <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
            <Field label="Nama Lengkap" placeholder="Contoh: Mario Wijaya" value={nama} onChange={setNama} required />
            <Field
              label="Email"
              type="email"
              placeholder="nama@kropbarbershop.id"
              value={email}
              onChange={setEmail}
              required
              autoComplete="email"
            />
            <Field
              label="Nama Usaha atau Outlet"
              placeholder="Contoh: KROP Barbershop"
              value={namaUsaha}
              onChange={setNamaUsaha}
              required
            />
            <PasswordField
              label="Kata Sandi"
              placeholder="Minimal 8 karakter"
              value={password}
              onChange={setPassword}
              show={showPassword}
              onToggle={() => setShowPassword((v) => !v)}
              autoComplete="new-password"
            />
            <PasswordField
              label="Konfirmasi Kata Sandi"
              placeholder="Ulangi kata sandi"
              value={konfirmasi}
              onChange={setKonfirmasi}
              show={showKonfirmasi}
              onToggle={() => setShowKonfirmasi((v) => !v)}
              autoComplete="new-password"
            />
            <label className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-neutral-600">
              <input
                type="checkbox"
                checked={setujuSyarat}
                onChange={(e) => setSetujuSyarat(e.target.checked)}
                className="mt-0.5 rounded border-neutral-300"
              />
              Saya menyetujui Syarat & Ketentuan penggunaan sistem KROP POS.
            </label>
            {formError ? (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                {formError}
              </p>
            ) : null}
            <PrimaryButton type="submit" fullWidth disabled={submitting || status === 'loading'}>
              {submitting ? 'Memproses…' : 'Daftar →'}
            </PrimaryButton>
          </form>
        )}

        {!sukses ? (
          <p className="mt-6 text-center text-sm text-neutral-600">
            Sudah punya akun?{' '}
            <Link to="/login" className="font-semibold text-krop-ink underline">
              Masuk di sini
            </Link>
          </p>
        ) : null}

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

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required,
  autoComplete,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
  required?: boolean
  autoComplete?: string
}) {
  return (
    <label className="block text-sm font-medium text-neutral-700">
      {label}
      <input
        type={type}
        required={required}
        autoComplete={autoComplete}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-neutral-200 px-3 py-3 text-base outline-none transition focus:border-krop-ink focus:ring-2 focus:ring-krop-ink/20"
      />
    </label>
  )
}

function PasswordField({
  label,
  value,
  onChange,
  placeholder,
  show,
  onToggle,
  autoComplete,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  show: boolean
  onToggle: () => void
  autoComplete?: string
}) {
  return (
    <label className="block text-sm font-medium text-neutral-700">
      {label}
      <div className="relative mt-1.5">
        <input
          type={show ? 'text' : 'password'}
          required
          autoComplete={autoComplete}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-xl border border-neutral-200 px-3 py-3 pr-11 text-base outline-none transition focus:border-krop-ink focus:ring-2 focus:ring-krop-ink/20"
        />
        <button
          type="button"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500"
          onClick={onToggle}
          aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
        >
          {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
    </label>
  )
}