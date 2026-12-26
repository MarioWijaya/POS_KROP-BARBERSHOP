import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'
import { AturanTab } from './AturanTab'
import { RekapTab } from './RekapTab'

type Outlet = Database['public']['Tables']['outlet']['Row']

async function muatOutletAktif(): Promise<Outlet[]> {
  const { data, error } = await supabase
    .from('outlet')
    .select('*')
    .eq('aktif', true)
    .order('nama')
  if (error) throw error
  return data ?? []
}

type TabId = 'rekap' | 'aturan'

const TABS: { id: TabId; label: string }[] = [
  { id: 'rekap', label: 'Rekap Pembayaran' },
  { id: 'aturan', label: 'Aturan & Riwayat Komisi' },
]

export function PayrollPage() {
  const [tab, setTab] = useState<TabId>('rekap')
  const { data: outlet, loading, error } = useAsyncData(muatOutletAktif, [])

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Payroll & Komisi"
        description="Dua pekerjaan pada satu menu: tutup periode (rekap & bayar) dan kelola aturan komisi untuk transaksi mendatang."
      />

      <PayrollTabBar active={tab} onChange={setTab} />

      {error ? (
        <p className="mb-4 text-sm text-red-600">{error}</p>
      ) : null}

      {tab === 'rekap' ? (
        loading ? (
          <p className="text-sm text-neutral-500">Memuat cabang…</p>
        ) : (
          <RekapTab outlet={outlet} />
        )
      ) : (
        <AturanTab />
      )}
    </div>
  )
}

function PayrollTabBar({
  active,
  onChange,
}: {
  active: TabId
  onChange: (id: TabId) => void
}) {
  return (
    <div
      className="mb-6 flex gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1"
      role="tablist"
      aria-label="Payroll dan komisi"
    >
      {TABS.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={active === item.id}
          onClick={() => onChange(item.id)}
          className={[
            'flex-1 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
            active === item.id
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900',
          ].join(' ')}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}