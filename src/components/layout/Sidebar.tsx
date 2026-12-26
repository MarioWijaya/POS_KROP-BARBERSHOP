import { NavLink, useLocation } from 'react-router-dom'
import { navGroupedForPeran } from '../../config/navigation'
import type { Peran } from '../../auth/types'
import { OutletContextCard } from './OutletContextCard'
import { SidebarUserCard } from './SidebarUserCard'
import { navIconForId } from './sidebar-icons'

type Props = {
  peran: Peran
  email?: string
  onSignOut: () => void
  className?: string
  onNavigate?: () => void
}

export function Sidebar({
  peran,
  email,
  onSignOut,
  className = '',
  onNavigate,
}: Props) {
  const grouped = navGroupedForPeran(peran)
  const location = useLocation()

  return (
    <nav
      data-ui="sidebar"
      className={`flex h-full w-[248px] flex-col border-r border-[#eaecef] bg-white pb-1 ${className}`}
      aria-label="Menu utama"
    >
      <div className="px-4 pb-1 pt-5">
        <img
          src="/krop-wordmark.png"
          alt="KROP Barbershop"
          width={112}
          height={32}
          className="h-8 w-[112px] object-contain object-left"
        />
      </div>

      <OutletContextCard />

      <NavSections
        grouped={grouped}
        onNavigate={onNavigate}
        pathname={location.pathname}
      />

      <SidebarUserCard email={email} peran={peran} onSignOut={onSignOut} />
    </nav>
  )
}

function NavSections({
  grouped,
  onNavigate,
  pathname,
}: {
  grouped: ReturnType<typeof navGroupedForPeran>
  onNavigate?: () => void
  pathname: string
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
      {grouped.map((section) => (
        <div key={section.group} className="mb-3 last:mb-0">
          <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            {section.label}
          </p>
          <ul className="space-y-1">
            {section.items.map((item) => (
              <li key={item.id}>
                <NavLink
                  data-ui={
                    item.id === 'transaksi' &&
                    (pathname === item.path ||
                      pathname.startsWith('/transaksi/'))
                      ? 'activeMenu'
                      : undefined
                  }
                  to={item.path}
                  onClick={onNavigate}
                  title={item.hint}
                  className={({ isActive }) =>
                    [
                      'flex h-[34px] items-center gap-2.5 rounded-lg px-3 text-[12px] font-medium leading-[17px] transition-colors',
                      isActive
                        ? 'bg-krop-ink text-white'
                        : 'text-neutral-700 hover:bg-[#f7f8fa]',
                    ].join(' ')
                  }
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center opacity-90">
                    {navIconForId(item.id)}
                  </span>
                  <span className="truncate">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}