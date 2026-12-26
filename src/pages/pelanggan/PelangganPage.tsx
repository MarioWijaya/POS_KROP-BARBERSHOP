import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState } from '../../components/ui/EmptyState'

export function PelangganPage() {
  return (
    <div className="pos-page w-full">
      <PageHeader title="Pelanggan" description="Pelanggan berdaftar opsional, catatan rambut, riwayat kunjungan, total belanja." />
      <EmptyState message="Modul ini akan diisi pada langkah pembangunan berikutnya (Fase 1)." />
    </div>
  )
}
