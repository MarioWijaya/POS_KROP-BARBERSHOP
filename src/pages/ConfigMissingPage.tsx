export function ConfigMissingPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-neutral-50 px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-amber-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-neutral-900">Konfigurasi Supabase belum ada</h1>
        <p className="mt-3 text-sm leading-relaxed text-neutral-600">
          Layar kosong karena variabel lingkungan Vite untuk Supabase belum diisi. Buat
          file <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">.env</code>{' '}
          di root proyek (sejajar dengan <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">package.json</code>
          ), lalu isi:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-neutral-900 p-4 text-xs text-neutral-100">
{`VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJ...`}
        </pre>
        <p className="mt-4 text-sm text-neutral-600">
          Nilai diambil dari dashboard Supabase → Project Settings → API (Project URL
          dan anon/public key). Setelah menyimpan, hentikan dev server dan jalankan lagi{' '}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">npm run dev</code>.
        </p>
      </div>
    </div>
  )
}