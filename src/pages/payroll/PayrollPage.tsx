import { useState } from 'react'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'
import { AturanTab } from './AturanTab'
import { KomisiTab } from './KomisiTab'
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

type TabId = 'komisi' | 'rekap' | 'aturan'

const TABS: { id: TabId; label: string }[] = [
  { id: 'komisi', label: 'Komisi' },
  { id: 'rekap', label: 'Rekap Bayar' },
  { id: 'aturan', label: 'Aturan Komisi' },
]

const DESKRIPSI_TAB: Record<TabId, string> = {
  komisi:
    'Ringkasan komisi per barber. Bayar atau atur rate lewat tombol di atas tabel.',
  rekap: 'Tutup periode: siapkan pembayaran gaji + komisi, lalu tandai sudah dibayar.',
  aturan:
    'Atur default komisi, override per produk, dan lihat histori komisi per transaksi.',
}

export function PayrollPage() {
  const [tab, setTab] = useState<TabId>('komisi')
  const { data: outlet, loading, error } = useAsyncData(muatOutletAktif, [])

  return (
    <div className="pos-page w-full">
      <PageHeader description={DESKRIPSI_TAB[tab]} />

      <PayrollTabBar active={tab} onChange={setTab} />

      {error ? (
        <p className="mb-4 text-sm text-red-600">{error}</p>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Memuat cabang…</p>
      ) : tab === 'komisi' ? (
        <KomisiTab
          outlet={outlet}
          onBukaAtur={() => setTab('aturan')}
          onBukaBayar={() => setTab('rekap')}
        />
      ) : tab === 'rekap' ? (
        <RekapTab outlet={outlet} />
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
      className="mb-6 inline-flex max-w-full flex-wrap gap-1 rounded-full border border-[#eaecef] bg-[#f7f8fa] p-1"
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
            'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
            active === item.id
              ? 'bg-white text-[#171717] shadow-sm'
              : 'text-neutral-600 hover:text-[#171717]',
          ].join(' ')}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}