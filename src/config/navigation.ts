import type { Peran } from '../auth/types'

export type NavGroup = 'operasional' | 'manajemen'

export type NavItem = {
  id: string
  label: string
  path: string
  peran: Peran[]
  group: NavGroup
  hint?: string
}

const GROUP_LABEL: Record<NavGroup, string> = {
  operasional: 'Operasional',
  manajemen: 'Manajemen',
}

/** Urutan dan hak akses sesuai BRIEF §8 / PRD tabel 10b + UI/UX §5.1 */
export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    peran: ['pemilik', 'kasir'],
    group: 'operasional',
  },
  {
    id: 'transaksi',
    label: 'Transaksi Baru',
    path: '/transaksi/baru',
    peran: ['kasir', 'pemilik'],
    group: 'operasional',
  },
  {
    id: 'riwayat',
    label: 'Riwayat',
    path: '/riwayat',
    peran: ['pemilik', 'kasir'],
    group: 'operasional',
  },
  {
    id: 'pelanggan',
    label: 'Pelanggan',
    path: '/pelanggan',
    peran: ['pemilik', 'kasir'],
    group: 'operasional',
  },
  {
    id: 'layanan',
    label: 'Layanan',
    path: '/layanan',
    peran: ['pemilik'],
    group: 'manajemen',
  },
  {
    id: 'produk-stok',
    label: 'Produk & Stok',
    path: '/produk-stok',
    peran: ['pemilik', 'kasir'],
    group: 'manajemen',
  },
  {
    id: 'karyawan',
    label: 'Karyawan',
    path: '/karyawan',
    peran: ['pemilik'],
    group: 'manajemen',
  },
  {
    id: 'payroll-komisi',
    label: 'Payroll & Komisi',
    path: '/payroll-komisi',
    peran: ['pemilik'],
    group: 'manajemen',
    hint: 'Tab Rekap Pembayaran · Tab Aturan & Riwayat Komisi',
  },
  {
    id: 'laporan',
    label: 'Laporan',
    path: '/laporan',
    peran: ['pemilik'],
    group: 'manajemen',
  },
  {
    id: 'tutup-kas',
    label: 'Tutup Kas',
    path: '/tutup-kas',
    peran: ['pemilik', 'kasir'],
    group: 'manajemen',
  },
  {
    id: 'pengeluaran',
    label: 'Pengeluaran',
    path: '/pengeluaran',
    peran: ['pemilik', 'kasir'],
    group: 'manajemen',
  },
  {
    id: 'promo',
    label: 'Promo',
    path: '/promo',
    peran: ['pemilik'],
    group: 'manajemen',
  },
  {
    id: 'setelan',
    label: 'Setelan',
    path: '/setelan',
    peran: ['pemilik'],
    group: 'manajemen',
  },
  {
    id: 'outlet',
    label: 'Outlet',
    path: '/outlet',
    peran: ['pemilik'],
    group: 'manajemen',
  },
]

export function navItemsForPeran(peran: Peran): NavItem[] {
  return NAV_ITEMS.filter((item) => item.peran.includes(peran))
}

export function navGroupedForPeran(
  peran: Peran,
): { group: NavGroup; label: string; items: NavItem[] }[] {
  const items = navItemsForPeran(peran)
  const groups: NavGroup[] = ['operasional', 'manajemen']
  return groups
    .map((group) => ({
      group,
      label: GROUP_LABEL[group],
      items: items.filter((i) => i.group === group),
    }))
    .filter((g) => g.items.length > 0)
}

export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => item.path === pathname)
}