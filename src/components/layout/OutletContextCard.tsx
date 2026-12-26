import { useOutletEfektif } from '../../auth/useOutletEfektif'

/** Kartu outlet sidebar — statis, tanpa dropdown (PRD / F2). */
export function OutletContextCard() {
  const { outlet, loading, belumTerikat, error } = useOutletEfektif()

  if (error) {
    return (
      <div className="px-4 py-3">
        <p className="text-xs text-red-600">Gagal memuat cabang.</p>
      </div>
    )
  }

  if (belumTerikat) {
    return (
      <div className="px-4 py-3">
        <p className="text-xs text-neutral-500">Belum ada cabang.</p>
      </div>
    )
  }

  if (loading || !outlet) {
    return (
      <div className="px-4 py-4">
        <p className="text-xs text-neutral-500">Memuat cabang…</p>
      </div>
    )
  }

  const statusLabel = outlet.aktif ? 'Buka' : 'Tutup'

  return (
    <div
      data-ui="outlet"
      className="mx-3 mb-2 mt-2 flex min-h-[60px] w-[calc(100%-1.5rem)] items-center justify-between gap-2 rounded-xl bg-[#171717] px-3 py-2.5"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold leading-4 text-white">
          {outlet.nama}
        </p>
        <p className="mt-1 flex items-center gap-1.5 truncate text-[11px] leading-4 text-neutral-400">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${outlet.aktif ? 'bg-emerald-400' : 'bg-neutral-500'}`}
            aria-hidden
          />
          <span className="truncate">
            {statusLabel} · {outlet.jumlah_kursi} kursi
          </span>
        </p>
      </div>
      <svg
        className="h-4 w-4 shrink-0 text-neutral-500"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden
      >
        <path
          d="M6 4l4 4-4 4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}