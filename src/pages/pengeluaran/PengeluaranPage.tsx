import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAuth } from '../../auth/useAuth'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'
import { PengeluaranListTab } from './PengeluaranListTab'
import { TutupKasTab } from './TutupKasTab'

type TabId = 'pengeluaran' | 'tutup'

async function muatOutlet() {
  const res = await supabase
    .from('outlet')
    .select('*')
    .eq('aktif', true)
    .order('nama')
  if (res.error) throw res.error
  return res.data ?? []
}

export function PengeluaranPage() {
  const { isPemilik, outletId } = useAuth()
  const [tab, setTab] = useState<TabId>('pengeluaran')

  const { data: outlet } = useAsyncData(
    muatOutlet,
    [] as Database['public']['Tables']['outlet']['Row'][],
  )

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Pengeluaran"
        description="Kas keluar non-transaksi dan tutup kas harian. Satu tutup kas per cabang per hari; selisih dihitung di database."
      />

      <KasTabBar active={tab} onChange={setTab} />

      {tab === 'pengeluaran' ? (
        <PengeluaranListTab
          isPemilik={isPemilik}
          outletKasir={outletId}
          outlet={outlet}
        />
      ) : (
        <TutupKasTab
          isPemilik={isPemilik}
          outletKasir={outletId}
          outlet={outlet}
        />
      )}
    </div>
  )
}

function KasTabBar({
  active,
  onChange,
}: {
  active: TabId
  onChange: (t: TabId) => void
}) {
  const tabs: { id: TabId; label: string }[] = [
    { id: 'pengeluaran', label: 'Kas keluar' },
    { id: 'tutup', label: 'Tutup kas' },
  ]
  return (
    <nav
      className="mb-6 flex gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1"
      role="tablist"
      aria-label="Pengeluaran dan tutup kas"
    >
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition ${
            active === t.id
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900'
          }`}
        >
          {t.label}
        </button>
      ))}
    </nav>
  )
}