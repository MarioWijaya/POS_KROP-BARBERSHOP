export function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return 'Rp' + new Intl.NumberFormat('id-ID').format(value)
}

/** F2 dashboard — spasi setelah Rp sesuai PDF. */
export function formatRupiahF2(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return `Rp\u00a0${new Intl.NumberFormat('id-ID').format(value)}`
}

export function formatJam(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Makassar',
  }).format(date)
}

export function formatTanggalRingkasan(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(`${value.length === 10 ? value : value.slice(0, 10)}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return formatTanggal(value)
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Makassar',
  }).format(date)
}

export function formatTanggal(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Makassar',
  }).format(date)
}

export function formatWaktu(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Makassar',
  }).format(date)
}

/** Tanggal hari ini di Asia/Makassar (WITA) dalam format YYYY-MM-DD. */
export function hariIniWita(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export function toInt(value: string): number | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const n = Number(trimmed)
  if (!Number.isInteger(n)) return null
  return n
}
