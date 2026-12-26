import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { findNavItem } from '../../config/navigation'
import { Sidebar } from './Sidebar'
import { formatTanggal, hariIniWita } from '../../lib/format'
import '../../pages/dashboard/dashboard-f2.css'

export function AppLayout() {
  const { user, peran, signOut } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  if (!peran) return null

  const current = findNavItem(location.pathname)
  const tanggal = formatTanggal(hariIniWita())
  const isSale = location.pathname === '/transaksi/baru'
  const isDashboard = location.pathname === '/dashboard'

  return (
    <div data-sale={isSale || undefined} className="min-h-svh bg-krop-canvas">
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 h-full w-[280px] max-w-[85vw]">
            <Sidebar
              peran={peran}
              email={user?.email}
              onSignOut={() => void signOut()}
              className="h-full shadow-xl"
              onNavigate={() => setMobileOpen(false)}
            />
          </div>
        </div>
      ) : null}

      <div className="pos-shell min-h-svh md:grid">
        <div className="hidden md:block">
          <Sidebar
            peran={peran}
            email={user?.email}
            onSignOut={() => void signOut()}
            className="pos-sidebar"
          />
        </div>

        <div className="pos-main flex min-h-svh min-w-0 flex-col">
          <header
            className={`sticky top-0 z-30 flex items-center gap-3 border-b border-neutral-200 bg-white/95 backdrop-blur ${
              isDashboard || isSale ? 'px-4 py-2 md:hidden' : 'px-4 py-3 md:px-5'
            }`}
          >
            <button
              type="button"
              className="rounded-xl border border-neutral-200 px-3 py-2 text-sm font-medium md:hidden"
              onClick={() => setMobileOpen(true)}
            >
              Menu
            </button>
            {!isDashboard && !isSale ? (
              <PageHeading current={current} tanggal={tanggal} />
            ) : (
              <span className="text-sm font-semibold text-krop-ink md:hidden">
                {isSale ? current?.label : "Dashboard"}
              </span>
            )}
          </header>

          <main
            className={`flex-1 min-w-0 ${isSale ? 'pos-main--tx' : isDashboard ? 'pos-main--dashboard' : 'pos-main--fluid p-4 md:p-5'}`}
          >
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}

function PageHeading({
  current,
  tanggal,
}: {
  current: ReturnType<typeof findNavItem>
  tanggal: string
}) {
  return (
    <div>
      <h2 className="text-lg font-bold tracking-tight text-krop-ink">
        {current?.label ?? 'KROP POS'}
      </h2>
      <p className="text-xs text-neutral-500">{tanggal} · WITA</p>
    </div>
  )
}