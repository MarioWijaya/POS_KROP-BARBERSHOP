import type { Database } from '../types/database'

export type JenisItem = Database['public']['Enums']['jenis_item']
export type MetodeBayar = Database['public']['Enums']['metode_bayar']
export type Promo = Database['public']['Tables']['promo']['Row']

export type ItemKeranjang = {
  key: string
  jenis: JenisItem
  id: string
  nama: string
  harga_satuan: number
  jumlah: number
  barber_id: string | null
  stok_tersedia?: number
}

export function hitungSubtotal(items: ItemKeranjang[]): number {
  return items.reduce((sum, item) => sum + item.harga_satuan * item.jumlah, 0)
}

/** Basis potongan promo sesuai cakupan (PRD 8.2). */
export function basisPromo(
  promo: Promo,
  items: ItemKeranjang[],
  layananPromoIds: Set<string>,
): number {
  return items.reduce((sum, item) => {
    if (promo.cakupan === 'semua_layanan' && item.jenis === 'layanan') {
      return sum + item.harga_satuan * item.jumlah
    }
    if (
      promo.cakupan === 'layanan_tertentu' &&
      item.jenis === 'layanan' &&
      layananPromoIds.has(item.id)
    ) {
      return sum + item.harga_satuan * item.jumlah
    }
    if (promo.cakupan === 'semua_produk' && item.jenis === 'produk') {
      return sum + item.harga_satuan * item.jumlah
    }
    return sum
  }, 0)
}

export type PerkiraanTotal = {
  subtotal: number
  potonganPromo: number
  total: number
}

/**
 * Perkiraan total untuk tampilan kasir. Nilai final yang tersimpan adalah
 * jawaban RPC fn_simpan_transaksi (server adalah sumber kebenaran).
 * Promo: persen dihitung dari subtotal setelah diskon manual (PRD 8.2).
 */
export function perkirakanTotal(
  items: ItemKeranjang[],
  diskonManual: number,
  promo: Promo | null,
  layananPromoIds: Set<string>,
): PerkiraanTotal {
  const subtotal = hitungSubtotal(items)
  const diskon = Math.min(Math.max(diskonManual, 0), subtotal)
  if (!promo) {
    return { subtotal, potonganPromo: 0, total: subtotal - diskon }
  }
  const basis = basisPromo(promo, items, layananPromoIds)
  const rasio = subtotal > 0 ? (subtotal - diskon) / subtotal : 0
  const basisSetelahDiskon = Math.floor(basis * rasio)
  const potongan =
    promo.jenis_potongan === 'persen'
      ? Math.floor((basisSetelahDiskon * promo.besaran) / 100)
      : Math.min(basisSetelahDiskon, promo.besaran)
  const total = Math.max(0, subtotal - diskon - potongan)
  return { subtotal, potonganPromo: potongan, total }
}

export function promoSedangBerlaku(
  promo: Promo,
  outletId: string | null,
  waktu: Date = new Date(),
): boolean {
  if (!promo.aktif) return false
  if (promo.outlet_id !== null && promo.outlet_id !== outletId) return false
  if (new Date(promo.mulai).getTime() > waktu.getTime()) return false
  if (promo.berakhir !== null && new Date(promo.berakhir).getTime() < waktu.getTime()) {
    return false
  }
  if (promo.kuota !== null && promo.terpakai >= promo.kuota) return false
  return true
}

export type ItemPayload = {
  jenis: JenisItem
  id: string
  barber_id: string | null
  jumlah: number
}

export function kePayloadItems(items: ItemKeranjang[]): ItemPayload[] {
  return items.map((item) => ({
    jenis: item.jenis,
    id: item.id,
    barber_id: item.barber_id,
    jumlah: item.jumlah,
  }))
}

/** Validasi sisi klien — harus sama artinya dengan penolakan server. */
export function validasiKeranjang(input: {
  items: ItemKeranjang[]
  diskonManual: number
  alasanDiskon: string
  batasDiskonKasir: number | null
  isKasir: boolean
  metode: MetodeBayar
  uangDiterima: number | null
  totalPerkiraan: number
  /** Lewati cek uang tunai (mis. sebelum modal pembayaran). */
  abaikanUangTunai?: boolean
}): string | null {
  const {
    items,
    diskonManual,
    alasanDiskon,
    batasDiskonKasir,
    isKasir,
    metode,
    uangDiterima,
    totalPerkiraan,
    abaikanUangTunai = false,
  } = input

  if (items.length === 0) return 'Keranjang kosong.'

  const hasLayanan = items.some((i) => i.jenis === 'layanan')
  if (hasLayanan && items.some((i) => i.jenis === 'layanan' && !i.barber_id)) {
    return 'Pilih barber untuk setiap layanan.'
  }

  for (const item of items) {
    if (!Number.isInteger(item.jumlah) || item.jumlah <= 0) {
      return `Jumlah ${item.nama} harus bilang bulat lebih dari 0.`
    }
    if (
      item.jenis === 'produk' &&
      item.stok_tersedia !== undefined &&
      item.jumlah > item.stok_tersedia
    ) {
      return `Stok ${item.nama} tidak cukup (tersedia ${item.stok_tersedia}).`
    }
  }

  if (!Number.isInteger(diskonManual) || diskonManual < 0) {
    return 'Diskon manual tidak boleh negatif.'
  }
  if (diskonManual > 0 && !alasanDiskon.trim()) {
    return 'Alasan diskon wajib diisi bila ada diskon manual.'
  }
  if (
    isKasir &&
    batasDiskonKasir !== null &&
    diskonManual > batasDiskonKasir
  ) {
    return `Diskon manual melebihi batas kasir (${batasDiskonKasir}).`
  }

  if (metode === 'tunai' && !abaikanUangTunai) {
    if (uangDiterima === null) return 'Uang diterima wajib diisi untuk pembayaran tunai.'
    if (!Number.isInteger(uangDiterima) || uangDiterima < 0) {
      return 'Uang diterima harus angka bulat rupiah.'
    }
    if (uangDiterima < totalPerkiraan) {
      return 'Uang diterima kurang dari total transaksi.'
    }
  }

  return null
}
