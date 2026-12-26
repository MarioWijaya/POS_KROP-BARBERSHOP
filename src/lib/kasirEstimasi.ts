import { cariAturanBerlaku, type AturanKomisi } from './komisi'
import type { ItemKeranjang } from './transaksi'

/** Estimasi komisi per item untuk tampilan kasir (server tetap otoritatif). */
export function nilaiKomisiItem(
  aturan: AturanKomisi,
  hargaBaris: number,
  jumlah: number,
): number {
  if (aturan.mode === 'nominal') {
    return (aturan.nominal ?? 0) * jumlah
  }
  const pct = aturan.persen ?? 0
  return Math.floor((hargaBaris * pct) / 100)
}

export function estimasiKomisiKeranjang(
  items: ItemKeranjang[],
  aturanSemua: AturanKomisi[],
  tanggal: string = new Date().toISOString().slice(0, 10),
): number {
  return items.reduce((sum, item) => {
    const jenis = item.jenis === 'layanan' ? 'layanan' : 'produk'
    const aturan = cariAturanBerlaku(aturanSemua, jenis, item.id, tanggal)
    if (!aturan) return sum
    const baris = item.harga_satuan * item.jumlah
    return sum + nilaiKomisiItem(aturan, baris, item.jumlah)
  }, 0)
}