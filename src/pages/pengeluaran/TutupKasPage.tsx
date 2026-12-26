import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import { formatTanggal, hariIniWita } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { Database } from '../../types/database'
import { TutupKasTab } from './TutupKasTab'

type Outlet = Database['public']['Tables']['outlet']['Row']

export function TutupKasPage() {
  const { isPemilik, peran, outletId: outletKasir } = useAuth()
  const hari = hariIniWita()

  const loader = async () => {
    const { data, error } = await supabase
      .from('outlet')
      .select('*')
      .order('nama')
    if (error) throw error
    return (data ?? []) as Outlet[]
  }
  const { data: outlet } = useAsyncData(loader, [] as Outlet[])

  const outletNama =
    outlet.find((o) => o.id === outletKasir)?.nama ??
    outlet.find((o) => o.aktif)?.nama ??
    'Outlet'

  return (
    <div className="pos-page w-full">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          title="Tutup Kas"
          description={`${formatTanggal(hari)} · ${outletNama}`}
        />
        <Link
          to="/laporan"
          className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
        >
          Riwayat Tutup Kas
        </Link>
      </div>
      <TutupKasTab
        isPemilik={isPemilik || peran === 'pemilik'}
        outletKasir={outletKasir}
        outlet={outlet ?? []}
      />
    </div>
  )
}