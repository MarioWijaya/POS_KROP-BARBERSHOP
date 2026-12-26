import { PageHeader } from '../../components/ui/PageHeader'
import { useAuth } from '../../auth/useAuth'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'
import { PengeluaranListTab } from './PengeluaranListTab'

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

  const { data: outlet } = useAsyncData(
    muatOutlet,
    [] as Database['public']['Tables']['outlet']['Row'][],
  )

  return (
    <div className="pos-page w-full">
      <PageHeader
        title="Pengeluaran"
        description="Kas keluar non-transaksi untuk operasional harian outlet."
      />

      <div className="mt-6">
        <PengeluaranListTab
          isPemilik={isPemilik}
          outletKasir={outletId}
          outlet={outlet}
        />
      </div>
    </div>
  )
}