type Props = {
  halaman: number
  totalHalaman: number
  totalItem: number
  perHalaman: number
  onHalaman: (page: number) => void
  labelItem?: string
}

export function TablePagination({
  halaman,
  totalHalaman,
  totalItem,
  perHalaman,
  onHalaman,
  labelItem = 'item',
}: Props) {
  if (totalItem <= perHalaman) return null

  const halamanAktif = Math.min(halaman, totalHalaman)
  const dari = (halamanAktif - 1) * perHalaman + 1
  const sampai = Math.min(halamanAktif * perHalaman, totalItem)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 px-3 py-3 text-sm text-neutral-600">
      <p>
        Menampilkan{' '}
        <span className="font-semibold text-neutral-900">
          {dari}–{sampai}
        </span>{' '}
        dari{' '}
        <span className="font-semibold text-neutral-900">{totalItem}</span>{' '}
        {labelItem}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onHalaman(Math.max(1, halamanAktif - 1))}
          disabled={halamanAktif <= 1}
          className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-40"
        >
          Sebelumnya
        </button>
        <span className="min-w-[64px] text-center text-xs font-semibold tabular-nums text-neutral-700">
          {halamanAktif} / {totalHalaman}
        </span>
        <button
          type="button"
          onClick={() => onHalaman(Math.min(totalHalaman, halamanAktif + 1))}
          disabled={halamanAktif >= totalHalaman}
          className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-40"
        >
          Berikutnya
        </button>
      </div>
    </div>
  )
}

export function gunakanPotonganHalaman<T>(
  daftar: T[],
  halaman: number,
  perHalaman: number,
): { potongan: T[]; totalHalaman: number; halamanAktif: number } {
  const totalHalaman = Math.max(1, Math.ceil(daftar.length / perHalaman))
  const halamanAktif = Math.min(halaman, totalHalaman)
  const potongan = daftar.slice(
    (halamanAktif - 1) * perHalaman,
    halamanAktif * perHalaman,
  )
  return { potongan, totalHalaman, halamanAktif }
}