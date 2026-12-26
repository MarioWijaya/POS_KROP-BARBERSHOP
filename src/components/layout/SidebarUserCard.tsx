const peranLabel: Record<string, string> = {
  pemilik: 'Pemilik',
  kasir: 'Kasir',
  barber: 'Barber',
}

function inisialDariEmail(email?: string): string {
  if (!email) return 'K'
  const bagian = email.split('@')[0] ?? ''
  const kata = bagian.split(/[._-]/).filter(Boolean)
  if (kata.length >= 2) {
    return (kata[0]![0]! + kata[1]![0]!).toUpperCase()
  }
  return bagian.slice(0, 2).toUpperCase() || 'K'
}

type Props = {
  email?: string
  peran: string
  onSignOut: () => void
}

export function SidebarUserCard({ email, peran, onSignOut }: Props) {
  const inisial = inisialDariEmail(email)
  const nama = email?.split('@')[0]?.replace(/[._]/g, ' ') ?? 'Pengguna'

  return (
    <div className="mt-auto shrink-0 border-t border-neutral-200 px-3 py-3">
      <div className="flex items-center gap-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#171717] text-[11px] font-bold text-white"
          aria-hidden
        >
          {inisial}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-semibold leading-[17px] text-[#171717]">
            {nama}
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
            {peranLabel[peran] ?? peran}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="rounded-lg border border-neutral-200 p-2 text-neutral-600 hover:bg-krop-canvas"
          title="Keluar"
          aria-label="Keluar"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
          </svg>
        </button>
      </div>
    </div>
  )
}