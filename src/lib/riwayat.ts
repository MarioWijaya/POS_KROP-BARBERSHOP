import { supabase } from './supabase'
import type { Database } from '../types/database'
import type { MetodeBayar } from './transaksi'

export type StatusTransaksi = Database['public']['Enums']['status_transaksi']
export type ItemTransaksi = Database['public']['Tables']['item_transaksi']['Row']
export type TransaksiRow = Database['public']['Tables']['transaksi']['Row']

export const LABEL_METODE: Record<MetodeBayar, string> = {
  tunai: 'Tunai',
  qris: 'QRIS',
  transfer: 'Transfer',
  kartu: 'Kartu',
}

export type FilterRiwayat = {
  tanggalDari: string
  tanggalSampai: string
  outletId: string
  metode: MetodeBayar | ''
  barberId: string
  layananId: string
  produkId: string
  status: StatusTransaksi | ''
}

export type TransaksiRingkas = {
  id: string
  kode: string
  tanggal: string
  waktu: string
  status: StatusTransaksi
  total: number
  metode_bayar: MetodeBayar
  outlet_id: string
  outlet: { nama: string } | null
  item_transaksi: {
    barber_id: string | null
    barber: { nama: string } | null
  }[]
}

export type TransaksiDetail = TransaksiRow & {
  outlet: { nama: string } | null
  kasir: { nama: string } | null
  pelanggan: { nama: string } | null
  promo: { kode: string; nama: string } | null
  item_transaksi: (ItemTransaksi & { barber: { nama: string } | null })[]
}

/** Validasi rentang tanggal filter (frontend). */
export function validasiFilterRiwayat(filter: FilterRiwayat): string | null {
  if (
    filter.tanggalDari &&
    filter.tanggalSampai &&
    filter.tanggalDari > filter.tanggalSampai
  ) {
    return 'Tanggal "dari" tidak boleh setelah tanggal "sampai".'
  }
  return null
}

/** Validasi alasan void di UI — selaras dengan pesan RPC `Alasan void wajib diisi.` */
export function ringkasanDaftarTransaksi(daftar: TransaksiRingkas[]): {
  jumlah: number
  omzet: number
  dibatalkan: number
} {
  let omzet = 0
  let dibatalkan = 0
  for (const row of daftar) {
    if (row.status === 'selesai') omzet += row.total
    if (row.status === 'dibatalkan') dibatalkan += 1
  }
  return { jumlah: daftar.length, omzet, dibatalkan }
}

export function validasiVoid(alasan: string): string | null {
  if (!alasan.trim()) return 'Alasan void wajib diisi.'
  return null
}

export function namaBarberDariItem(
  items: TransaksiRingkas['item_transaksi'],
): string {
  const names = new Set<string>()
  for (const row of items) {
    if (row.barber?.nama) names.add(row.barber.nama)
  }
  if (names.size === 0) return '—'
  return [...names].join(', ')
}

function selectDaftar(innerItem: boolean) {
  const itemEmbed = innerItem
    ? 'item_transaksi!inner(barber_id, barber:barber_id(nama), layanan_id, produk_id)'
    : 'item_transaksi(barber_id, barber:barber_id(nama), layanan_id, produk_id)'
  return [
    'id',
    'kode',
    'tanggal',
    'waktu',
    'status',
    'total',
    'metode_bayar',
    'outlet_id',
    `outlet:outlet_id(nama)`,
    itemEmbed,
  ].join(', ')
}

export async function muatDaftarTransaksi(
  filter: FilterRiwayat,
): Promise<TransaksiRingkas[]> {
  const innerItem = Boolean(
    filter.barberId || filter.layananId || filter.produkId,
  )
  let query = supabase
    .from('transaksi')
    .select(selectDaftar(innerItem))
    .order('waktu', { ascending: false })
    .limit(200)

  if (filter.tanggalDari) query = query.gte('tanggal', filter.tanggalDari)
  if (filter.tanggalSampai) query = query.lte('tanggal', filter.tanggalSampai)
  if (filter.outletId) query = query.eq('outlet_id', filter.outletId)
  if (filter.metode) query = query.eq('metode_bayar', filter.metode)
  if (filter.status) query = query.eq('status', filter.status)
  if (filter.barberId) {
    query = query.eq('item_transaksi.barber_id', filter.barberId)
  }
  if (filter.layananId) {
    query = query.eq('item_transaksi.layanan_id', filter.layananId)
  }
  if (filter.produkId) {
    query = query.eq('item_transaksi.produk_id', filter.produkId)
  }

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as unknown as TransaksiRingkas[]
}

export async function muatDetailTransaksi(
  transaksiId: string,
): Promise<TransaksiDetail> {
  const { data, error } = await supabase
    .from('transaksi')
    .select(
      `*,
      outlet:outlet_id(nama),
      kasir:kasir_id(nama),
      pelanggan:pelanggan_id(nama),
      promo:promo_id(kode, nama),
      item_transaksi(*, barber:barber_id(nama))`,
    )
    .eq('id', transaksiId)
    .single()

  if (error) throw error
  const detail = data as unknown as TransaksiDetail
  detail.item_transaksi.sort((a, b) => a.urutan - b.urutan)
  return detail
}

export async function voidTransaksi(
  transaksiId: string,
  alasan: string,
): Promise<TransaksiRow> {
  const validasi = validasiVoid(alasan)
  if (validasi) throw new Error(validasi)

  const { data, error } = await supabase.rpc('fn_void_transaksi', {
    p_transaksi: transaksiId,
    p_alasan: alasan.trim(),
  })

  if (error) throw error
  return data as TransaksiRow
}