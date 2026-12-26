import type { ReactNode } from 'react'

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function Ic({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
      {children}
    </svg>
  )
}

const ICONS: Record<string, ReactNode> = {
  dashboard: (
    <Ic>
      <path {...stroke} d="M2.5 6.5 8 2.5l5.5 4v7H2.5v-7Z" />
    </Ic>
  ),
  transaksi: (
    <Ic>
      <path {...stroke} d="M3 4h10v9H3zM6 7h4M6 9.5h2.5" />
    </Ic>
  ),
  riwayat: (
    <Ic>
      <path {...stroke} d="M3 4h10M3 8h7M3 12h5" />
    </Ic>
  ),
  pelanggan: (
    <Ic>
      <path {...stroke} d="M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3.5 13c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" />
    </Ic>
  ),
  layanan: (
    <Ic>
      <path {...stroke} d="m4 12 8-8m-5 0h5v5" />
    </Ic>
  ),
  'produk-stok': (
    <Ic>
      <path {...stroke} d="M3 5.5 8 3l5 2.5-5 2.5-5-2.5ZM3 8.5 8 11l5-2.5M8 6v5" />
    </Ic>
  ),
  karyawan: (
    <Ic>
      <path {...stroke} d="M6 13v-2.5a2 2 0 0 1 4 0V13M4 6h8v7H4z" />
    </Ic>
  ),
  'payroll-komisi': (
    <Ic>
      <path {...stroke} d="M3 12V4h10v8M6 8h4" />
    </Ic>
  ),
  laporan: (
    <Ic>
      <path {...stroke} d="M4 12V6h2v6M7 12V4h2v8M10 12V8h2v4" />
    </Ic>
  ),
  'tutup-kas': (
    <Ic>
      <path {...stroke} d="M3 6.5h10v7H3zM5.5 6.5V4.5h5v2" />
    </Ic>
  ),
  pengeluaran: (
    <Ic>
      <path {...stroke} d="M4 4h8v8H4zM7 7h2v2H7z" />
    </Ic>
  ),
  promo: (
    <Ic>
      <path {...stroke} d="M3 6.5 5.5 4 8 6.5 10.5 4 13 6.5M3 12h10" />
    </Ic>
  ),
  setelan: (
    <Ic>
      <path {...stroke} d="M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM3 8h1M12 8h1M8 3v1M8 12v1" />
    </Ic>
  ),
  outlet: (
    <Ic>
      <path {...stroke} d="M3 7 8 3l5 4v6H3V7Z" />
    </Ic>
  ),
}

export function navIconForId(id: string): ReactNode {
  return ICONS[id] ?? (
    <Ic>
      <circle {...stroke} cx="8" cy="8" r="3" />
    </Ic>
  )
}