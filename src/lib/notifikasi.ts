import { supabase } from './supabase'
import { formatRupiah, formatWaktu } from './format'
import type { Database } from '../types/database'

type BarisTransaksi = Database['public']['Tables']['transaksi']['Row']

export type TransaksiMasuk = {
  id: string
  kode: string
  total: number
  metode_bayar: BarisTransaksi['metode_bayar']
  outlet_id: string
  waktu: string
  kasir_id?: string
}

/** Simpan id transaksi yang sudah dinotifikasi (agar tidak dobel antar subscribe+fallback). */
const MAX_INGATAN = 500
const terlihat = new Set<string>()

export function sudahTerlihat(id: string): boolean {
  return terlihat.has(id)
}

export function tandaiTerlihat(id: string): void {
  terlihat.add(id)
  if (terlihat.size > MAX_INGATAN) {
    const lama = [...terlihat].slice(0, terlihat.size - MAX_INGATAN)
    for (const x of lama) terlihat.delete(x)
  }
}

/** Id transaksi yang dibuat perangkat ini — tidak perlu dinotifikasi ke diri sendiri. */
const transaksiSendiriSet = new Set<string>()

export function tandaiTransaksiSendiri(id: string): void {
  transaksiSendiriSet.add(id)
  const daftar = [...transaksiSendiriSet]
  if (daftar.length > 100) {
    for (const x of daftar.slice(0, daftar.length - 100)) {
      transaksiSendiriSet.delete(x)
    }
  }
}

export function adalahTransaksiSendiri(id: string): boolean {
  return transaksiSendiriSet.has(id)
}

export type IzinNotifikasi = 'default' | 'granted' | 'denied' | 'unsupported'

export function izinNotifikasiBrowser(): IzinNotifikasi {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported'
  }
  return Notification.permission as IzinNotifikasi
}

export async function mintaIzinNotifikasiBrowser(): Promise<IzinNotifikasi> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported'
  }
  if (Notification.permission === 'granted') return 'granted'
  if (Notification.permission === 'denied') return 'denied'
  try {
    const hasil = await Notification.requestPermission()
    return hasil as IzinNotifikasi
  } catch {
    return 'default'
  }
}

export function tampilkanNotifikasiBrowser(t: TransaksiMasuk): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false
  if (Notification.permission !== 'granted') return false
  try {
    const n = new Notification('Transaksi baru masuk', {
      body: `${t.kode} · ${formatRupiah(t.total)} · ${t.metode_bayar.toUpperCase()} · ${formatWaktu(t.waktu)}`,
      tag: `krop-transaksi-${t.id}`,
      icon: '/krop-mark.png',
      badge: '/pwa-192.png',
      data: { url: '/riwayat', transaksiId: t.id },
    })
    n.onclick = () => {
      window.focus()
      window.location.assign('/riwayat')
      n.close()
    }
    return true
  } catch {
    return false
  }
}

let audioCtx: AudioContext | null = null

/** Bunyi singkat (WebAudio) saat tabian — tanpa file audio. */
export function bunyikanNotifikasi(): void {
  if (typeof window === 'undefined') return
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!Ctx) return
    if (!audioCtx) audioCtx = new Ctx()
    if (audioCtx.state === 'suspended') void audioCtx.resume()
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, audioCtx.currentTime)
    osc.frequency.setValueAtTime(1174, audioCtx.currentTime + 0.12)
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.12, audioCtx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.28)
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.start()
    osc.stop(audioCtx.currentTime + 0.3)
  } catch {
    /* abaikan audio error */
  }
}

/**
 * Transaksi selesai terbaru untuk satu outlet (fallback bila realtime tidak
 * tersedia: RLS/replika realtime dimatikan). Mengembalikan daftar kecil id
 * terbaru agar bisa dibandingkan dengan `terlihat`.
 */
export async function muatTransaksiTerbaru(
  outletId: string | null,
  batas = 10,
): Promise<TransaksiMasuk[]> {
  let q = supabase
    .from('transaksi')
    .select('id, kode, total, metode_bayar, outlet_id, waktu, kasir_id')
    .eq('status', 'selesai')
    .order('waktu', { ascending: false })
    .limit(batas)
  if (outletId) q = q.eq('outlet_id', outletId)
  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as TransaksiMasuk[]
}

/**
 * Berlangganan transaksi baru. Memakai dua kanal agar tetap terkirim antar
 * perangkat:
 * 1. Postgres Changes (bila tabel `transaksi` sudah masuk publikasi realtime)
 * 2. Broadcast lokal `krop:transaksi` (dikirim oleh kasir setelah simpan)
 */
export function langgananTransaksiMasuk(
  outletId: string | null,
  onMasuk: (t: TransaksiMasuk) => void,
): () => void {
  const kanal = supabase.channel('krop-transaksi-masuk', {
    config: { broadcast: { self: false } },
  })

  kanal
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'transaksi',
        ...(outletId ? { filter: `outlet_id=eq.${outletId}` } : {}),
      },
      (payload) => {
        const row = payload.new as Partial<BarisTransaksi>
        if (!row || row.status !== 'selesai' || !row.id || !row.kode) return
        onMasuk({
          id: row.id,
          kode: row.kode,
          total: row.total ?? 0,
          metode_bayar: row.metode_bayar ?? 'tunai',
          outlet_id: row.outlet_id ?? '',
          waktu: row.waktu ?? new Date().toISOString(),
          kasir_id: row.kasir_id,
        })
      },
    )
    .on('broadcast', { event: 'transaksi-baru' }, (msg) => {
      const t = msg.payload as TransaksiMasuk | null
      if (!t || !t.id || !t.kode) return
      if (outletId && t.outlet_id !== outletId) return
      onMasuk(t)
    })
    .subscribe()

  return () => {
    void supabase.removeChannel(kanal)
  }
}

/** Kirim broadcast ke perangkat lain setelah kasir berhasil menyimpan transaksi. */
export function sebarkanTransaksiBaru(t: TransaksiMasuk): void {
  const kanal = supabase.channel('krop-transaksi-masuk')
  void kanal.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      void kanal.send({
        type: 'broadcast',
        event: 'transaksi-baru',
        payload: t,
      })
      setTimeout(() => void supabase.removeChannel(kanal), 1500)
    }
  })
}
