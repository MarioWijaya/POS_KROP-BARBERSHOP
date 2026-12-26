import { Package, Scissors, Sparkles } from 'lucide-react'
import { formatRupiahF2 } from '../../../../lib/format'
import type { Database } from '../../../../types/database'

type Barber = Database['public']['Tables']['barber']['Row']

type LayananRow = {
  id: string
  nama: string
  harga: number
  durasi_menit: number
  kategori: string | null
}

type ProdukRow = {
  id: string
  nama: string
  harga_jual: number
}

type Props = {
  barber: Barber[]
  barberId: string
  onBarberId: (id: string) => void
  tabAktif: string
  onTab: (tab: string) => void
  kategoriLayanan: string[]
  layanan: LayananRow[]
  produk: ProdukRow[]
  stokProduk: (id: string) => number
  jumlahDiKeranjang: (jenis: 'layanan' | 'produk', id: string) => number
  onTambahLayanan: (row: LayananRow) => void
  onTambahProduk: (row: ProdukRow) => void
  itemDataUi?: (index: number, jenis: 'layanan' | 'produk', id: string) => string | undefined
}

function ikonKategori(nama: string) {
  const k = nama.toLowerCase()
  if (k.includes('cukur') || k.includes('jenggot')) return Sparkles
  if (k.includes('perawatan')) return Sparkles
  return Scissors
}

function durasiLabel(menit: number) {
  return `${menit} MENIT`
}

export function KasirKatalog({
  barber,
  barberId,
  onBarberId,
  tabAktif,
  onTab,
  kategoriLayanan,
  layanan,
  produk,
  stokProduk,
  jumlahDiKeranjang,
  onTambahLayanan,
  onTambahProduk,
  itemDataUi,
}: Props) {
  const tabs = [...kategoriLayanan, 'Produk']
  const tampilProduk = tabAktif === 'Produk'
  const layananFilter = tampilProduk
    ? []
    : layanan.filter((l) => (l.kategori?.trim() || 'Lainnya') === tabAktif)

  const barberTampil = barber.filter((b) => b.id && b.nama)

  return (
    <div className="tx-catalog">
      <div className="tx-header">
        <h1 className="tx-title">Transaksi Baru</h1>
        <div className="tx-barber-row">
          <span className="tx-barber-label">Barber:</span>
          <div
            className="tx-barber-toggle"
            data-ui="barber"
            role="group"
            aria-label="Pilih barber"
          >
            {barberTampil.length === 0 ? (
              <span className="text-xs text-krop-muted">Memuat barber…</span>
            ) : (
              barberTampil.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className="tx-barber-pill"
                  data-active={barberId === b.id}
                  onClick={() => onBarberId(b.id)}
                >
                  {b.nama}
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="tx-tabs" data-ui="categories" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={tabAktif === tab}
            className="tx-tab"
            data-active={tabAktif === tab}
            onClick={() => onTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="tx-grid">
        {tampilProduk
          ? produk.map((row, index) => {
              const stok = stokProduk(row.id)
              const qty = jumlahDiKeranjang('produk', row.id)
              const uiKey = itemDataUi?.(index, 'produk', row.id)
              return (
                <button
                  key={row.id}
                  type="button"
                  data-ui={uiKey}
                  disabled={stok <= 0}
                  aria-pressed={qty > 0}
                  aria-label={`${row.nama}, stok ${stok}, ${formatRupiahF2(row.harga_jual)}${qty > 0 ? `, ${qty} di keranjang` : ''}`}
                  className="tx-item"
                  onClick={() => onTambahProduk(row)}
                >
                  {qty > 0 ? <span className="tx-item-badge">{qty}×</span> : null}
                  <div className="tx-item-icon">
                    <Package className="h-5 w-5" aria-hidden />
                  </div>
                  <p className="tx-item-name">{row.nama}</p>
                  <p className="tx-item-meta">STOK {stok}</p>
                  <p className="tx-item-price">{formatRupiahF2(row.harga_jual)}</p>
                </button>
              )
            })
          : layananFilter.map((row, index) => {
              const qty = jumlahDiKeranjang('layanan', row.id)
              const Ikon = ikonKategori(tabAktif)
              const uiKey = itemDataUi?.(index, 'layanan', row.id)
              return (
                <button
                  key={row.id}
                  type="button"
                  data-ui={uiKey}
                  aria-pressed={qty > 0}
                  aria-label={`${row.nama}, ${row.durasi_menit} menit, ${formatRupiahF2(row.harga)}${qty > 0 ? `, ${qty} di keranjang` : ''}`}
                  className="tx-item"
                  onClick={() => onTambahLayanan(row)}
                >
                  {qty > 0 ? <span className="tx-item-badge">{qty}×</span> : null}
                  <div className="tx-item-icon">
                    <Ikon className="h-5 w-5" aria-hidden />
                  </div>
                  <p className="tx-item-name">{row.nama}</p>
                  <p className="tx-item-meta">{durasiLabel(row.durasi_menit)}</p>
                  <p className="tx-item-price">{formatRupiahF2(row.harga)}</p>
                </button>
              )
            })}
        {!tampilProduk && layananFilter.length === 0 ? (
          <p className="col-span-full text-sm text-krop-muted">
            Tidak ada layanan di kategori ini.
          </p>
        ) : null}
        {tampilProduk && produk.length === 0 ? (
          <p className="col-span-full text-sm text-krop-muted">
            Belum ada produk aktif.
          </p>
        ) : null}
      </div>
    </div>
  )
}