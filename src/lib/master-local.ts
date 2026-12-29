/** Metadata UI yang belum ada kolom di DB — disimpan per id di localStorage. */

export type JenisProdukUi = 'bahan' | 'alat'

export type ProdukMeta = {
  sku?: string
  jenis?: JenisProdukUi
  kategori?: string
  catatan?: string
}

export type LayananMeta = {
  ikon?: string
}

const KEY_PRODUK = 'krop-produk-meta-v1'
const KEY_LAYANAN = 'krop-layanan-meta-v1'
const KEY_KEAHLIAN = 'krop-keahlian-barber-v1'
const KEY_PEMILIK_MELAYANI = 'krop-pemilik-melayani-v1'

function bacaMap<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, T>
    }
  } catch {
    /* ignore */
  }
  return {}
}

function simpanMap<T>(key: string, map: Record<string, T>) {
  localStorage.setItem(key, JSON.stringify(map))
}

export function metaProduk(produkId: string): ProdukMeta {
  return bacaMap<ProdukMeta>(KEY_PRODUK)[produkId] ?? {}
}

export function setMetaProduk(produkId: string, meta: ProdukMeta) {
  const map = bacaMap<ProdukMeta>(KEY_PRODUK)
  map[produkId] = meta
  simpanMap(KEY_PRODUK, map)
}

export function metaLayanan(layananId: string): LayananMeta {
  return bacaMap<LayananMeta>(KEY_LAYANAN)[layananId] ?? {}
}

export function setMetaLayanan(layananId: string, meta: LayananMeta) {
  const map = bacaMap<LayananMeta>(KEY_LAYANAN)
  map[layananId] = meta
  simpanMap(KEY_LAYANAN, map)
}

export function keahlianBarber(barberId: string): string[] {
  return bacaMap<string[]>(KEY_KEAHLIAN)[barberId] ?? []
}

export function setKeahlianBarber(barberId: string, layananIds: string[]) {
  const map = bacaMap<string[]>(KEY_KEAHLIAN)
  map[barberId] = layananIds
  simpanMap(KEY_KEAHLIAN, map)
}

export function pemilikMelayani(penggunaId: string): boolean {
  const map = bacaMap<boolean>(KEY_PEMILIK_MELAYANI)
  return map[penggunaId] ?? false
}

export function setPemilikMelayani(penggunaId: string, aktif: boolean) {
  const map = bacaMap<boolean>(KEY_PEMILIK_MELAYANI)
  map[penggunaId] = aktif
  simpanMap(KEY_PEMILIK_MELAYANI, map)
}
