import { registerSW } from 'virtual:pwa-register'

/**
 * Service worker hanya untuk aset build + font (bukan mode offline transaksi — brief §12).
 */
export function daftarkanServiceWorker(): void {
  if (!import.meta.env.PROD) return

  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        registration.update().catch(() => {
          /* abaikan jaringan bermasalah */
        })
      }
    },
    onRegisterError(error) {
      console.warn('PWA: gagal mendaftarkan service worker', error)
    },
  })
}