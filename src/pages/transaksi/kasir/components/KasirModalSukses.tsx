import { Check, MessageCircle, X } from 'lucide-react'
import type { ItemKeranjang, MetodeBayar } from '../../../../lib/transaksi'
import { formatRupiah } from '../../../../lib/format'
import {
  Dialog,
  DialogContent,
  DialogOverlay,
  DialogPortal,
} from '@/components/ui/dialog'
import type { Database } from '../../../../types/database'

type Transaksi = Database['public']['Tables']['transaksi']['Row']

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  trx: Transaksi
  items: ItemKeranjang[]
  namaOutlet: string
  namaPelanggan: string
  promoNama: string | null
  potonganPromo: number
  diskonManual: number
  barberNama: (id: string | null) => string
  onSelesai: () => void
  onTransaksiBaru: () => void
}

function labelMetode(m: MetodeBayar) {
  switch (m) {
    case 'tunai':
      return 'Tunai'
    case 'qris':
      return 'QRIS'
    case 'transfer':
      return 'Transfer'
    case 'kartu':
      return 'Kartu'
  }
}

function pesanWhatsApp(
  trx: Transaksi,
  outlet: string,
  items: ItemKeranjang[],
  total: number,
) {
  const baris = items
    .map(
      (i) =>
        `• ${i.jumlah}x ${i.nama} — ${formatRupiah(i.harga_satuan * i.jumlah)}`,
    )
    .join('\n')
  const teks = `Terima kasih sudah berkunjung ke ${outlet}!\n\nStruk ${trx.kode}\n${baris}\n\nTotal: ${formatRupiah(total)}`
  return `https://wa.me/?text=${encodeURIComponent(teks)}`
}

export function KasirModalSukses({
  open,
  onOpenChange,
  trx,
  items,
  namaOutlet,
  namaPelanggan,
  promoNama,
  potonganPromo,
  diskonManual,
  barberNama,
  onSelesai,
  onTransaksiBaru,
}: Props) {
  const waktu = new Date(trx.dibuat_pada).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const barberUtama =
    items.find((i) => i.jenis === 'layanan' && i.barber_id)?.barber_id ??
    items.find((i) => i.barber_id)?.barber_id ??
    null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay className="tx-dialog-overlay" />
        <DialogContent
          showCloseButton={false}
          className="tx-dialog-payment tx-dialog-payment--f27"
          data-ui="receipt"
        >
          <div className="tx-dialog-payment-grid tx-dialog-payment-grid--f27">
            <div className="tx-dialog-white tx-receipt-white">
              <div className="tx-receipt-check" aria-hidden>
                <Check className="h-8 w-8 text-white" strokeWidth={3} />
              </div>
              <p className="tx-receipt-eyebrow">Pembayaran Berhasil</p>
              <p className="tx-receipt-amount tabular-nums">
                {formatRupiah(trx.total)}
              </p>
              <p className="tx-receipt-desc">
                {trx.metode_bayar === 'tunai' ? (
                  <>
                    Tunai diterima {formatRupiah(trx.uang_diterima)} · Kembalian{' '}
                    <span className="font-semibold">
                      {formatRupiah(trx.kembalian)}
                    </span>
                  </>
                ) : (
                  <>Metode {labelMetode(trx.metode_bayar)}</>
                )}
              </p>

              <div className="tx-receipt-cash-row">
                <div className="tx-receipt-cash-box" data-ui="cashPaid">
                  <p className="tx-receipt-box-label">Tunai Diterima</p>
                  <p className="tx-receipt-box-value tabular-nums">
                    {trx.metode_bayar === 'tunai'
                      ? formatRupiah(trx.uang_diterima)
                      : '—'}
                  </p>
                </div>
                <div className="tx-receipt-change-box" data-ui="change">
                  <p className="tx-receipt-box-label">Kembalian</p>
                  <p className="tx-receipt-box-value tabular-nums">
                    {trx.metode_bayar === 'tunai'
                      ? formatRupiah(trx.kembalian)
                      : '—'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="tx-receipt-share"
                data-ui="share"
                onClick={() =>
                  window.open(
                    pesanWhatsApp(trx, namaOutlet, items, trx.total),
                    '_blank',
                    'noopener,noreferrer',
                  )
                }
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                Bagikan via WhatsApp
              </button>

              <div className="tx-receipt-actions">
                <button
                  type="button"
                  className="tx-receipt-done"
                  data-ui="done"
                  onClick={onSelesai}
                >
                  Selesai
                </button>
                <button
                  type="button"
                  className="tx-receipt-new"
                  data-ui="newSale"
                  onClick={onTransaksiBaru}
                >
                  Transaksi Baru
                </button>
              </div>
            </div>

            <div className="tx-dialog-dark tx-receipt-dark">
              <div className="tx-pay-dark-head">
                <p className="tx-pay-dark-eyebrow">Struk Pembayaran</p>
                <button
                  type="button"
                  className="tx-pay-close"
                  aria-label="Tutup"
                  onClick={() => onOpenChange(false)}
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <p className="tx-receipt-outlet">{namaOutlet}</p>
              <p className="tx-receipt-meta">{waktu}</p>
              <p className="tx-receipt-meta">{trx.kode}</p>
              <p className="tx-receipt-meta">
                Pelanggan: {namaPelanggan}
                {barberUtama
                  ? ` · Barber: ${barberNama(barberUtama)}`
                  : null}
              </p>

              <hr className="tx-pay-dark-rule" />

              <div className="tx-pay-dark-items">
                {items.map((item) => (
                  <div key={item.key} className="tx-pay-dark-line">
                    <span>
                      {item.jumlah}× {item.nama}
                    </span>
                    <span className="tabular-nums">
                      {formatRupiah(item.harga_satuan * item.jumlah)}
                    </span>
                  </div>
                ))}
              </div>

              <hr className="tx-pay-dark-rule" />

              <div className="tx-pay-dark-line">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {formatRupiah(
                    items.reduce(
                      (s, i) => s + i.harga_satuan * i.jumlah,
                      0,
                    ),
                  )}
                </span>
              </div>
              {diskonManual > 0 ? (
                <div className="tx-pay-dark-line">
                  <span>Diskon manual</span>
                  <span className="tabular-nums">
                    −{formatRupiah(diskonManual)}
                  </span>
                </div>
              ) : null}
              {potonganPromo > 0 && promoNama ? (
                <div className="tx-pay-dark-line">
                  <span>{promoNama}</span>
                  <span className="tabular-nums">
                    −{formatRupiah(potonganPromo)}
                  </span>
                </div>
              ) : null}
              <div className="tx-pay-dark-line">
                <span>Metode</span>
                <span>{labelMetode(trx.metode_bayar)}</span>
              </div>

              <div className="tx-pay-dark-total">
                <span>Total Akhir</span>
                <span className="tabular-nums">{formatRupiah(trx.total)}</span>
              </div>
            </div>
          </div>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  )
}