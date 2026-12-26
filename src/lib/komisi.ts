import type { Database } from '../types/database'
import { formatRupiah } from './format'

export type AturanKomisi = Database['public']['Tables']['aturan_komisi']['Row']

function berlakuPada(aturan: AturanKomisi, tanggal: string): boolean {
  if (aturan.berlaku_mulai > tanggal) return false
  if (aturan.berlaku_sampai !== null && aturan.berlaku_sampai < tanggal) return false
  return true
}

/**
 * Urutan pencarian aturan (PRD 6.4): override sasaran -> default.
 * Bila ada beberapa versi yang berlaku, pilih yang paling akhir mulai berlakunya.
 */
export function cariAturanBerlaku(
  semua: AturanKomisi[],
  jenis: 'layanan' | 'produk',
  sasaranId: string,
  tanggal: string,
): AturanKomisi | null {
  const kandidat = semua.filter(
    (a) => a.jenis === jenis && berlakuPada(a, tanggal),
  )
  const pilihTerbaru = (rows: AturanKomisi[]) =>
    rows.reduce<AturanKomisi | null>((best, row) => {
      if (!best || row.berlaku_mulai > best.berlaku_mulai) return row
      return best
    }, null)

  const override = kandidat.filter((a) => a.sasaran_id === sasaranId)
  if (override.length > 0) return pilihTerbaru(override)

  const defaultRule = kandidat.filter((a) => a.sasaran_id === null)
  return pilihTerbaru(defaultRule)
}

export function formatAturanKomisi(
  aturan: AturanKomisi | null,
  satuan: 'kepala' | 'unit',
): string {
  if (!aturan) return 'Belum diatur'
  if (aturan.mode === 'nominal') {
    return `${formatRupiah(aturan.nominal ?? 0)} / ${satuan}`
  }
  return `${aturan.persen ?? 0}%`
}
