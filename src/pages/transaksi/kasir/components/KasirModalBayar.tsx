import { Delete, Smartphone, Wallet, X } from 'lucide-react'
import type { ItemKeranjang, MetodeBayar } from '../../../../lib/transaksi'
import { formatRupiah } from '../../../../lib/format'
import { Alert } from '../../../../components/ui/Alert'
import {
  Dialog,
  DialogContent,
  DialogOverlay,
  DialogPortal,
} from '@/components/ui/dialog'
import { cn } from 'cn'

const QUICK_CASH = [20_000, 50_000, 100_000, 200_000] as const

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  metode: MetodeBayar
  onMetode: (m: MetodeBayar) => void
  grupDigital: boolean
  uangTeks: string
  onUangTeks: (v: string) => void
  items: ItemKeranjang[]
  subtotal: number
  diskonManual: number
  potonganPromo: number
  promoNama: string | null
  total: number
  kembalian: number | null
  error: string | null
  submitting: boolean
  onKonfirmasi: () => void
}

function keypadDigit(
  digit: string,
  current: string,
  onChange: (v: string) => void,
) {
  if (digit === 'clear') {
    onChange('')
    return
  }
  if (digit === 'back') {
    onChange(current.slice(0, -1))
    return
  }
  const next = `${current}${digit}`.replace(/^0+(?=\d)/, '')
  if (next.length > 12) return
  onChange(next)
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['00', '0', 'back'],
] as const

export function KasirModalBayar({
  open,
  onOpenChange,
  metode,
  onMetode,
  grupDigital,
  uangTeks,
  onUangTeks,
  items,
  subtotal,
  diskonManual,
  potonganPromo,
  promoNama,
  total,
  kembalian,
  error,
  submitting,
  onKonfirmasi,
}: Props) {
  const tunai = metode === 'tunai'
  const diterimaTampil = uangTeks === '' ? 0 : Number(uangTeks) || 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay className="tx-dialog-overlay" />
        <DialogContent
          showCloseButton={false}
          className="tx-dialog-payment tx-dialog-payment--f17"
          data-ui="payment"
        >
          <div className="tx-dialog-payment-grid">
            <div className="tx-dialog-white tx-pay-white">
              <button
                type="button"
                className="tx-pay-split"
                data-ui="split"
                aria-pressed={false}
                disabled
              >
                Split Tagihan
              </button>
              <div className="tx-pay-top">
                <div className="tx-pay-top-text">
                  <p className="tx-pay-eyebrow">Pembayaran</p>
                  <h2 className="tx-pay-title">Proses Pembayaran</h2>
                </div>
              </div>
              <p className="tx-pay-desc">
                Pilih metode pembayaran. Untuk tunai, masukkan nominal diterima
                agar kembalian dapat dihitung otomatis.
              </p>

              <p className="tx-pay-metode-label">Metode Pembayaran</p>

              <div className="tx-pay-methods">
                <button
                  type="button"
                  data-ui="cash"
                  className={cn('tx-pay-method-card', tunai && 'is-active')}
                  onClick={() => onMetode('tunai')}
                  aria-pressed={tunai}
                >
                  <span className="tx-pay-method-icon" aria-hidden>
                    <Wallet className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <span className="tx-pay-method-body">
                    <span className="tx-pay-method-title">Tunai</span>
                    <span className="tx-pay-method-sub">Bayar langsung di kasir</span>
                  </span>
                </button>
                <button
                  type="button"
                  data-ui="qris"
                  className={cn(
                    'tx-pay-method-card',
                    !tunai && 'is-active',
                  )}
                  onClick={() => onMetode('qris')}
                  aria-pressed={!tunai}
                >
                  <span className="tx-pay-method-icon tx-pay-method-icon--qris" aria-hidden>
                    <Smartphone className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="tx-pay-method-body">
                    <span className="tx-pay-method-title">QRIS</span>
                    <span className="tx-pay-method-sub">Scan QR code</span>
                  </span>
                </button>
              </div>

              {tunai ? (
                <>
                  <div
                    className="tx-pay-quick-row tx-pay-quick-row--nominal"
                    data-ui="quickCash"
                  >
                    {QUICK_CASH.map((nom) => (
                      <button
                        key={nom}
                        type="button"
                        className="tx-pay-quick"
                        onClick={() => onUangTeks(String(nom))}
                      >
                        {formatRupiah(nom)}
                      </button>
                    ))}
                  </div>
                  <div className="tx-pay-cash-grid">
                    <div className="tx-pay-received-box" data-ui="received">
                      <p className="tx-pay-received-label">Diterima</p>
                      <p className="tx-pay-received-value tabular-nums">
                        {formatRupiah(diterimaTampil)}
                      </p>
                    </div>
                    <div className="tx-pay-change-box">
                      <p className="tx-pay-received-label">Kembalian</p>
                      <p className="tx-pay-change-value tabular-nums">
                        {kembalian !== null && kembalian >= 0
                          ? formatRupiah(kembalian)
                          : '—'}
                      </p>
                    </div>
                    <div className="tx-pay-keypad" data-ui="keypad">
                      {KEYPAD_ROWS.map((row) => (
                        <div key={row.join('-')} className="tx-pay-keypad-row">
                          {row.map((key) => (
                            <button
                              key={key}
                              type="button"
                              className="tx-pay-key"
                              onClick={() =>
                                keypadDigit(
                                  key === 'back' ? 'back' : key,
                                  uangTeks,
                                  onUangTeks,
                                )
                              }
                              aria-label={
                                key === 'back' ? 'Hapus digit' : key
                              }
                            >
                              {key === 'back' ? (
                                <Delete className="h-4 w-4" aria-hidden />
                              ) : (
                                key
                              )}
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="tx-pay-digital-hint">
                  {grupDigital
                    ? 'Pembayaran akan dicatat sebagai QRIS / digital setelah konfirmasi.'
                    : 'Pilih QRIS untuk pembayaran non-tunai.'}
                </p>
              )}

              {error ? (
                <div className="mt-4">
                  <Alert tone="error">{error}</Alert>
                </div>
              ) : null}
            </div>

            <div className="tx-dialog-dark">
              <div className="tx-pay-dark-head">
                <p className="tx-pay-dark-eyebrow">Transaksi Baru</p>
                <button
                  type="button"
                  className="tx-pay-close"
                  aria-label="Tutup"
                  onClick={() => onOpenChange(false)}
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <p className="tx-pay-dark-amount tabular-nums">
                {formatRupiah(total)}
              </p>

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
                <span className="tabular-nums">{formatRupiah(subtotal)}</span>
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

              <div className="tx-pay-dark-total">
                <span>Total</span>
                <span className="tabular-nums">{formatRupiah(total)}</span>
              </div>

              <button
                type="button"
                className="tx-pay-confirm"
                data-ui="confirm"
                disabled={submitting}
                onClick={onKonfirmasi}
              >
                {submitting ? 'Memproses…' : 'Konfirmasi Pembayaran'}
              </button>
            </div>
          </div>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  )
}