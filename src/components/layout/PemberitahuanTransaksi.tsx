import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, BellRing, X } from 'lucide-react'
import { useOutletEfektif } from '../../auth/useOutletEfektif'
import { formatRupiah, formatWaktu } from '../../lib/format'
import {
  adalahTransaksiSendiri,
  bunyikanNotifikasi,
  izinNotifikasiBrowser,
  langgananTransaksiMasuk,
  mintaIzinNotifikasiBrowser,
  muatTransaksiTerbaru,
  sudahTerlihat,
  tandaiTerlihat,
  tampilkanNotifikasiBrowser,
  type IzinNotifikasi,
  type TransaksiMasuk,
} from '../../lib/notifikasi'

const MAKS_TOAST = 3
const DURASI_TOAST_MS = 12_000
const JEDA_POLLING_MS = 15_000

export function PemberitahuanTransaksi() {
  const { outletId } = useOutletEfektif()
  const [izin, setIzin] = useState<IzinNotifikasi>(() => izinNotifikasiBrowser())
  const [toast, setToast] = useState<TransaksiMasuk[]>([])

  const outletRef = useRef<string | null>(outletId)
  useEffect(() => {
    outletRef.current = outletId
  }, [outletId])

  const hapusToast = useCallback((id: string) => {
    setToast((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const tangani = useCallback(
    (t: TransaksiMasuk) => {
      if (sudahTerlihat(t.id)) return
      tandaiTerlihat(t.id)
      if (adalahTransaksiSendiri(t.id)) return

      setToast((prev) => [t, ...prev.filter((x) => x.id !== t.id)].slice(0, MAKS_TOAST))
      bunyikanNotifikasi()
      tampilkanNotifikasiBrowser(t)
      setTimeout(() => hapusToast(t.id), DURASI_TOAST_MS)
    },
    [hapusToast],
  )

  const tanganiRef = useRef(tangani)
  useEffect(() => {
    tanganiRef.current = tangani
  }, [tangani])

  // Realtime + fallback polling
  useEffect(() => {
    let bersih = false
    let berhenti: (() => void) | null = null
    let idInterval: number | null = null

    const mulaiLangganan = () => {
      if (bersih) return
      berhenti = langgananTransaksiMasuk(outletRef.current, (t) =>
        tanganiRef.current(t),
      )
    }

    const polling = async () => {
      if (bersih) return
      try {
        const rows = await muatTransaksiTerbaru(outletRef.current)
        for (const t of rows) tanganiRef.current(t)
      } catch {
        /* abaikan: coba lagi pada tick berikutnya */
      }
    }

    void (async () => {
      const awal = await muatTransaksiTerbaru(outletRef.current)
      for (const t of awal) tandaiTerlihat(t.id)
      if (bersih) return
      mulaiLangganan()
      // Polling ringan sebagai cadangan bila realtime belum aktif.
      idInterval = window.setInterval(() => void polling(), JEDA_POLLING_MS)
    })()

    return () => {
      bersih = true
      berhenti?.()
      if (idInterval !== null) window.clearInterval(idInterval)
    }
  }, [])

  const mintaIzin = async () => {
    const hasil = await mintaIzinNotifikasiBrowser()
    setIzin(hasil)
  }

  return (
    <>
      <div className="ml-auto flex items-center gap-2">
        {izin === 'default' ? (
          <button
            type="button"
            onClick={() => void mintaIzin()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
            title="Aktifkan notifikasi browser untuk transaksi masuk"
          >
            <Bell className="size-4" />
            Aktifkan notifikasi
          </button>
        ) : izin === 'denied' ? (
          <span
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-400"
            title="Notifikasi diblokir browser — aktifkan dari setelan situs"
          >
            <BellRing className="size-4" />
            Notifikasi diblokir
          </span>
        ) : null}
      </div>

      <div className="pointer-events-none fixed right-4 top-20 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
        {toast.map((t) => (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#171717] bg-[#171717] px-4 py-3 text-white shadow-lg"
          >
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10">
              <BellRing className="size-4 text-emerald-300" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                Transaksi baru masuk
              </p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums">
                {t.kode} · {formatRupiah(t.total)}
              </p>
              <p className="mt-0.5 text-xs text-neutral-400">
                {t.metode_bayar.toUpperCase()} · {formatWaktu(t.waktu)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => hapusToast(t.id)}
              aria-label="Tutup notifikasi"
              className="rounded-lg p-1 text-neutral-400 hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>

    </>
  )
}
