import { useEffect, useState } from 'react'
import { ArrowRight, Delete, QrCode, Split, Wallet, X } from 'lucide-react'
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

/** Selaras mockup Transaksi.pdf (F17): 50rb, 100rb, 150rb, 200rb. */
const QUICK_CASH = [50_000, 100_000, 150_000, 200_000] as const

const MAX_DITERIMA = 999_999_999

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
  namaPelanggan: string
  barberNama: string
  error: string | null
  submitting: boolean
  onKonfirmasi: () => void
}

function clampDiterima(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(Math.round(n), MAX_DITERIMA)
}

function keypadDigitManual(
  digit: string,
  current: string,
  onChange: (v: string) => void,
) {
  if (digit === 'back') {
    onChange(current.slice(0, -1))
    return
  }
  const next = `${current}${digit}`.replace(/^0+(?=\d)/, '')
  if (next.length > 12) return
  const n = Number(next)
  if (!Number.isFinite(n)) return
  onChange(String(clampDiterima(n)))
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
  namaPelanggan,
  barberNama,
  error,
  submitting,
  onKonfirmasi,
}: Props) {
  const tunai = metode === 'tunai'
  const diterimaTampil = uangTeks === '' ? 0 : Number(uangTeks) || 0
  const angkaPanjang =
    diterimaTampil >= 100_000_000 ||
    formatRupiah(diterimaTampil).length > 16

  /** Setelah tombol cepat: angka keypad dijumlahkan (bukan digabung string). */
  const [quickBase, setQuickBase] = useState<number | null>(null)
  const [quickSuffix, setQuickSuffix] = useState('')

  useEffect(() => {
    if (!open) {
      setQuickBase(null)
      setQuickSuffix('')
    }
  }, [open])

  useEffect(() => {
    if (uangTeks === '') {
      setQuickBase(null)
      setQuickSuffix('')
    }
  }, [uangTeks])

  const applyQuick = (nom: number) => {
    setQuickBase(nom)
    setQuickSuffix('')
    onUangTeks(String(clampDiterima(nom)))
  }

  const onKeypad = (key: string) => {
    if (key === 'back') {
      if (quickBase !== null) {
        if (quickSuffix.length > 0) {
          const suffixBaru = quickSuffix.slice(0, -1)
          setQuickSuffix(suffixBaru)
          const total = quickBase + (suffixBaru === '' ? 0 : Number(suffixBaru))
          onUangTeks(String(clampDiterima(total)))
          return
        }
        setQuickBase(null)
        onUangTeks('')
        return
      }
      keypadDigitManual('back', uangTeks, onUangTeks)
      return
    }

    if (quickBase !== null) {
      const suffixBaru = `${quickSuffix}${key}`.replace(/^0+(?=\d)/, '')
      if (suffixBaru.length > 7) return
      setQuickSuffix(suffixBaru)
      onUangTeks(String(clampDiterima(quickBase + Number(suffixBaru))))
      return
    }

    keypadDigitManual(key, uangTeks, onUangTeks)
  }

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
              <header className="tx-pay-header">
                <div className="tx-pay-header-text">
                  <p className="tx-pay-eyebrow">Pembayaran</p>
                  <h2 className="tx-pay-title">Pilih metode pembayaran</h2>
                  <p className="tx-pay-desc">
                    Tagihan untuk{' '}
                    <span className="font-semibold text-[#171717]">
                      {namaPelanggan}
                    </span>{' '}
                    dikerjakan oleh{' '}
                    <span className="font-semibold text-[#171717]">
                      {barberNama}
                    </span>
                    .
                  </p>
                </div>
                <button
                  type="button"
                  className="tx-pay-split"
                  data-ui="split"
                  aria-pressed={false}
                  disabled
                >
                  <Split className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  Bayar Terpisah
                </button>
              </header>

              <p className="tx-pay-metode-label">Metode pembayaran</p>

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
                    <span className="tx-pay-method-sub">Cash drawer</span>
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
                  <span
                    className="tx-pay-method-icon tx-pay-method-icon--qris"
                    aria-hidden
                  >
                    <QrCode className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                  <span className="tx-pay-method-body">
                    <span className="tx-pay-method-title">QRIS</span>
                    <span className="tx-pay-method-sub">Scan QR</span>
                  </span>
                </button>
              </div>

              {tunai ? (
                <div className="tx-pay-cash-section">
                  <div className="tx-pay-amount-row">
                    <div
                      className="tx-pay-received-box"
                      data-ui="received"
                      data-long={angkaPanjang ? 'true' : undefined}
                    >
                      <p className="tx-pay-received-label">Diterima</p>
                      <p className="tx-pay-received-value tabular-nums">
                        {formatRupiah(diterimaTampil)}
                      </p>
                    </div>
                    <div
                      className="tx-pay-change-box"
                      data-long={angkaPanjang ? 'true' : undefined}
                    >
                      <p className="tx-pay-received-label">Kembalian</p>
                      <p className="tx-pay-change-value tabular-nums">
                        {kembalian !== null && kembalian >= 0
                          ? formatRupiah(kembalian)
                          : formatRupiah(0)}
                      </p>
                    </div>
                  </div>
                  <div className="tx-pay-cash-controls">
                    <div
                      className="tx-pay-quick-col"
                      data-ui="quickCash"
                    >
                      {QUICK_CASH.map((nom) => (
                        <button
                          key={nom}
                          type="button"
                          className="tx-pay-quick"
                          onClick={() => applyQuick(nom)}
                        >
                          {formatRupiah(nom)}
                        </button>
                      ))}
                    </div>
                    <div className="tx-pay-keypad" data-ui="keypad">
                      {KEYPAD_ROWS.map((row) => (
                        <div key={row.join('-')} className="tx-pay-keypad-row">
                          {row.map((key) => (
                            <button
                              key={key}
                              type="button"
                              className={cn(
                                'tx-pay-key',
                                key === 'back' && 'tx-pay-key--back',
                              )}
                              onClick={() =>
                                onKeypad(key === 'back' ? 'back' : key)
                              }
                              aria-label={key === 'back' ? 'Hapus digit' : key}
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
                </div>
              ) : (
                <p className="tx-pay-digital-hint">
                  {grupDigital
                    ? 'Pembayaran akan dicatat sebagai QRIS setelah konfirmasi.'
                    : 'Pilih QRIS untuk pembayaran non-tunai.'}
                </p>
              )}

              {error ? (
                <div className="mt-4">
                  <Alert tone="error">{error}</Alert>
                </div>
              ) : null}
            </div>

            <div className="tx-dialog-dark tx-pay-dark">
              <div className="tx-pay-dark-head">
                <div>
                  <p className="tx-pay-dark-eyebrow">Untuk dibayar</p>
                  <p className="tx-pay-dark-amount tabular-nums">
                    {formatRupiah(total)}
                  </p>
                </div>
                <button
                  type="button"
                  className="tx-pay-close"
                  aria-label="Tutup"
                  onClick={() => onOpenChange(false)}
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>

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
                <div className="tx-pay-dark-line tx-pay-dark-line--promo">
                  <span>{promoNama}</span>
                  <span className="tabular-nums">
                    −{formatRupiah(potonganPromo)}
                  </span>
                </div>
              ) : null}

              <div className="tx-pay-dark-total">
                <span className="tx-pay-dark-total-label">Total</span>
                <span className="tabular-nums">{formatRupiah(total)}</span>
              </div>

              <button
                type="button"
                className="tx-pay-confirm"
                data-ui="confirm"
                disabled={submitting}
                onClick={onKonfirmasi}
              >
                <span>
                  {submitting ? 'Memproses…' : 'Konfirmasi Pembayaran'}
                </span>
                {!submitting ? (
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                ) : null}
              </button>
            </div>
          </div>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  )
}
