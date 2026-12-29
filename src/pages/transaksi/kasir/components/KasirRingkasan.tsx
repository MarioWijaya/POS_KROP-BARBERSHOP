import { useState } from 'react'
import { Check, ChevronDown, ChevronRight, Minus, Plus } from 'lucide-react'
import type { ItemKeranjang, Promo } from '../../../../lib/transaksi'
import { formatRupiah } from '../../../../lib/format'
import { Alert } from '../../../../components/ui/Alert'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from 'cn'
import type { Database } from '../../../../types/database'

type Barber = Database['public']['Tables']['barber']['Row']
type Pelanggan = Database['public']['Tables']['pelanggan']['Row']

type Props = {
  items: ItemKeranjang[]
  barber: Barber[]
  barberId: string
  onBarberId: (id: string) => void
  pelanggan: Pelanggan[]
  pelangganId: string
  onPelanggan: (id: string) => void
  promoPreset: Promo[]
  promoId: string | null
  onPromo: (id: string | null) => void
  promoKode: string
  onPromoKode: (v: string) => void
  onPakaiKode: () => void
  promoKodeError: string | null
  promoAktif: Promo | null
  potonganUntukPromo: (p: Promo) => number
  diskonMode: 'rp' | 'persen'
  onDiskonMode: (m: 'rp' | 'persen') => void
  diskonTeks: string
  onDiskonTeks: (v: string) => void
  diskonPersenTeks: string
  onDiskonPersenTeks: (v: string) => void
  alasanDiskon: string
  onAlasanDiskon: (v: string) => void
  subtotal: number
  diskonManual: number
  potonganPromo: number
  total: number
  grupMetode: 'tunai' | 'digital'
  onGrupMetode: (g: 'tunai' | 'digital') => void
  formError: string | null
  onUbahJumlah: (key: string, jumlah: number) => void
  onBayar: () => void
  onResetDiskon: () => void
  submitting: boolean
}

function kuotaTersisa(p: Promo): number | null {
  if (p.kuota == null) return null
  return Math.max(0, p.kuota - p.terpakai)
}

function subBaris(
  item: ItemKeranjang,
  barberNama: string | null,
): string {
  if (item.jenis === 'produk') {
    const stok = item.stok_tersedia
    return stok != null ? `Produk · stok ${stok}` : 'Produk'
  }
  const barber = barberNama ?? 'Barber'
  return `Layanan · ${barber}`
}

export function KasirRingkasan({
  items,
  barber,
  barberId,
  onBarberId,
  pelanggan,
  pelangganId,
  onPelanggan,
  promoPreset,
  promoId,
  onPromo,
  promoKode,
  onPromoKode,
  onPakaiKode,
  promoKodeError,
  promoAktif,
  potonganUntukPromo,
  diskonMode,
  onDiskonMode,
  diskonTeks,
  onDiskonTeks,
  diskonPersenTeks,
  onDiskonPersenTeks,
  alasanDiskon,
  onAlasanDiskon,
  subtotal,
  diskonManual,
  potonganPromo,
  total,
  grupMetode,
  onGrupMetode,
  formError,
  onUbahJumlah,
  onBayar,
  onResetDiskon,
  submitting,
}: Props) {
  const namaPelanggan =
    pelanggan.find((p) => p.id === pelangganId)?.nama ?? 'Walk-in'
  const barberUtama = barber.find((b) => b.id === barberId)?.nama ?? null
  const diskonInput = diskonMode === 'rp' ? diskonTeks : diskonPersenTeks
  const onDiskonInput =
    diskonMode === 'rp' ? onDiskonTeks : onDiskonPersenTeks
  const tampilAlasan = diskonManual > 0
  const [promoTerbuka, setPromoTerbuka] = useState(false)
  const [kodeTerbuka, setKodeTerbuka] = useState(false)
  const promoTerpilih = promoPreset.find((p) => p.id === promoId)

  return (
    <aside className="tx-cart" data-ui="cart">
      <div className="tx-cart-scroll">
        <div className="tx-cart-customer">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="tx-label-xs">Pelanggan</p>
              <p className="tx-customer-name mt-1">{namaPelanggan}</p>
            </div>
            <Select
              value={pelangganId || 'walkin'}
              onValueChange={(v) => onPelanggan(!v || v === 'walkin' ? '' : v)}
            >
              <SelectTrigger
                size="sm"
                className="tx-pilih-pelanggan shadow-none"
              >
                <SelectValue placeholder="+ Pilih">
                  {(value) =>
                    value === 'walkin' || !value
                      ? 'Walk-in'
                      : (pelanggan.find((p) => p.id === value)?.nama ??
                        'Walk-in')
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="walkin">Walk-in</SelectItem>
                {pelanggan.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="tx-barber-field">
            <p className="tx-label-xs">Barber</p>
            {barber.length === 0 ? (
              <p className="tx-customer-meta mt-1">Memuat barber…</p>
            ) : (
              <Select
                value={barberId || undefined}
                onValueChange={(v) => {
                  if (v) onBarberId(String(v))
                }}
              >
                <SelectTrigger
                  size="sm"
                  className="tx-pilih-barber shadow-none"
                  data-ui="barber"
                >
                  <SelectValue placeholder="Pilih barber">
                    {(value) =>
                      barber.find((b) => b.id === value)?.nama ??
                      'Pilih barber'
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {barber.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        <div className="tx-cart-items">
          {items.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#8e8e8e]">
              Keranjang masih kosong.
            </p>
          ) : (
            items.map((item) => {
              const barberBaris =
                item.jenis === 'layanan'
                  ? barber.find((b) => b.id === item.barber_id)?.nama ??
                    barberUtama
                  : null
              return (
                <div key={item.key} className="tx-line-item">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#171717] leading-tight">
                      {item.nama}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#525252]">
                      {subBaris(item, barberBaris)}
                    </p>
                  </div>
                  <div className="tx-stepper">
                    <button
                      type="button"
                      onClick={() => onUbahJumlah(item.key, item.jumlah - 1)}
                      aria-label={`Kurangi ${item.nama}`}
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden />
                    </button>
                    <span>{item.jumlah}</span>
                    <button
                      type="button"
                      onClick={() => onUbahJumlah(item.key, item.jumlah + 1)}
                      aria-label={`Tambah ${item.nama}`}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                  <p className="tx-line-price">
                    {formatRupiah(item.harga_satuan * item.jumlah)}
                  </p>
                </div>
              )
            })
          )}
        </div>

        <div className="tx-discount-block">
          <div className="tx-discount-row">
            <p className="text-xs font-semibold text-[#171717]">Diskon Manual</p>
            <button
              type="button"
              className="text-[11px] font-semibold text-[#8e8e8e] hover:text-[#525252]"
              onClick={onResetDiskon}
            >
              Reset
            </button>
          </div>
          <p className="mt-1 text-[11px] text-[#8e8e8e]">
            Hanya owner/manager yang bisa memberi diskon.
          </p>
          <div className="tx-discount-input-wrap">
            <div className="tx-discount-toggle">
              <button
                type="button"
                data-active={diskonMode === 'persen'}
                onClick={() => onDiskonMode('persen')}
              >
                %
              </button>
              <button
                type="button"
                data-active={diskonMode === 'rp'}
                onClick={() => onDiskonMode('rp')}
              >
                Rp
              </button>
            </div>
            <input
              type="text"
              inputMode={diskonMode === 'rp' ? 'numeric' : 'decimal'}
              className="tx-discount-field"
              data-ui="discount"
              value={diskonInput}
              onChange={(e) => onDiskonInput(e.target.value)}
              placeholder="0"
              aria-label="Nilai diskon manual"
            />
          </div>
          {tampilAlasan ? (
            <input
              type="text"
              className="tx-alasan-field mt-2"
              value={alasanDiskon}
              onChange={(e) => onAlasanDiskon(e.target.value)}
              placeholder="Alasan diskon (wajib)"
              aria-label="Alasan diskon"
            />
          ) : null}
        </div>

        <div className="tx-promo-collapse" data-ui="promos">
          <button
            type="button"
            className="tx-promo-collapse-trigger"
            aria-expanded={promoTerbuka}
            onClick={() => setPromoTerbuka((v) => !v)}
          >
            <span className="min-w-0 flex-1 text-left">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#525252]">
                Promo aktif
              </span>
              {promoTerpilih && !promoTerbuka ? (
                <span className="mt-0.5 block truncate text-[11px] font-semibold text-[#166534]">
                  {promoTerpilih.kode?.trim() || promoTerpilih.nama}
                </span>
              ) : (
                <span className="mt-0.5 block text-[11px] text-[#8e8e8e]">
                  {promoPreset.length === 0
                    ? 'Tidak ada promo'
                    : `${promoPreset.length} tersedia`}
                </span>
              )}
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 text-[#525252] transition-transform',
                promoTerbuka && 'rotate-180',
              )}
              aria-hidden
            />
          </button>
          {promoTerbuka ? (
            <div className="tx-promo-collapse-panel">
              {promoPreset.length === 0 ? (
                <p className="px-3 py-3 text-xs text-[#8e8e8e]">
                  Tidak ada promo aktif.
                </p>
              ) : (
                promoPreset.map((p) => {
                  const selected = promoId === p.id
                  const potongan = potonganUntukPromo(p)
                  const kuota = kuotaTersisa(p)
                  const kode = p.kode?.trim() || p.nama
                  const subtitle =
                    p.jenis_potongan === 'persen'
                      ? `Diskon ${p.besaran}% untuk layanan`
                      : 'Potongan untuk layanan terpilih'
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className="tx-promo-option w-full text-left"
                      data-selected={selected}
                      onClick={() => onPromo(selected ? null : p.id)}
                    >
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                          selected
                            ? 'border-[#166534] bg-[#166534] text-white'
                            : 'border-[#d4d4d4] bg-white',
                        )}
                        aria-hidden
                      >
                        {selected ? <Check className="h-2.5 w-2.5" /> : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-[#171717]">
                            {kode}
                          </span>
                          {kuota != null ? (
                            <span className="shrink-0 text-[10px] text-[#8e8e8e]">
                              {kuota} lagi
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-[#525252]">
                          {subtitle}
                        </span>
                      </span>
                      <span className="tx-promo-savings shrink-0">
                        {potongan > 0 ? `−${formatRupiah(potongan)}` : '—'}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          ) : null}

          <div className="tx-kode-promo">
            <button
              type="button"
              className="tx-promo-collapse-trigger tx-promo-collapse-trigger--sub w-full"
              aria-expanded={kodeTerbuka}
              onClick={() => setKodeTerbuka((v) => !v)}
            >
              <span className="text-[11px] font-semibold text-[#525252]">
                Pakai kode promo khusus
              </span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-[#525252] transition-transform',
                  kodeTerbuka && 'rotate-180',
                )}
                aria-hidden
              />
            </button>
            {kodeTerbuka ? (
              <div className="tx-promo-kode-row">
                <input
                  id="tx-promo-kode-input"
                  type="text"
                  value={promoKode}
                  onChange={(e) => onPromoKode(e.target.value)}
                  placeholder="Kode promo"
                  className="tx-alasan-field flex-1 uppercase"
                />
                <button
                  type="button"
                  className="tx-promo-pakai"
                  onClick={onPakaiKode}
                >
                  Pakai
                </button>
              </div>
            ) : null}
            {promoKodeError ? (
              <p className="mt-1 px-1 text-[11px] text-red-600">{promoKodeError}</p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="tx-cart-footer">
        <div className="flex justify-between text-sm text-[#525252]">
          <span>Subtotal</span>
          <span className="tabular-nums font-medium text-[#171717]">
            {formatRupiah(subtotal)}
          </span>
        </div>
        {potonganPromo > 0 && promoAktif ? (
          <div className="tx-promo-line">
            <span>Promo {promoAktif.kode ?? promoAktif.nama}</span>
            <span className="tabular-nums">−{formatRupiah(potonganPromo)}</span>
          </div>
        ) : diskonManual > 0 ? (
          <div className="tx-promo-line">
            <span>Diskon manual</span>
            <span className="tabular-nums">−{formatRupiah(diskonManual)}</span>
          </div>
        ) : null}
        <div className="mt-3 flex items-end justify-between gap-2">
          <span className="tx-total-label">Total</span>
          <span className="tx-total-amount">{formatRupiah(total)}</span>
        </div>

        <div className="tx-methods" data-ui="methods">
          <button
            type="button"
            className="tx-method-btn"
            data-active={grupMetode === 'tunai'}
            onClick={() => onGrupMetode('tunai')}
          >
            Tunai
          </button>
          <button
            type="button"
            className="tx-method-btn"
            data-active={grupMetode === 'digital'}
            onClick={() => onGrupMetode('digital')}
          >
            QRIS / Transfer
          </button>
        </div>

        {formError ? (
          <div className="mt-2">
            <Alert tone="error">{formError}</Alert>
          </div>
        ) : null}

        <button
          type="button"
          className="tx-pay-btn"
          data-ui="pay"
          disabled={submitting || items.length === 0}
          onClick={onBayar}
        >
          {submitting ? (
            'Menyimpan…'
          ) : (
            <span className="inline-flex items-center justify-center gap-1">
              Bayar · {formatRupiah(total)}
              <ChevronRight className="h-5 w-5" aria-hidden />
            </span>
          )}
        </button>
      </div>
    </aside>
  )
}
