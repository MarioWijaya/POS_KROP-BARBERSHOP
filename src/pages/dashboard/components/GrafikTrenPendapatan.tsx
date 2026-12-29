import { formatRupiahF2 } from '../../../lib/format'
import type { TitikTren } from '../../../lib/ringkasan'

const PLOT_H = 132

function singkatRupiah(n: number): string {
  if (n >= 1_000_000) return `${Math.round(n / 100_000) / 10}jt`
  if (n >= 1_000) return `${Math.round(n / 1000)}rb`
  return String(n)
}

type Props = {
  titik: TitikTren[]
  titikAktifKey: string | null
  onPilihTitik: (t: TitikTren) => void
  ringkasanMetode?: {
    tunai: number
    qris: number
    total: number
  }
  jumlahPelanggan?: number
  memuatRingkasan?: boolean
  /** "hari terpilih" untuk harian, "periode terpilih" untuk mingguan. */
  labelTerpilih?: string
  /** "Ketuk hari untuk rincian" / "Ketuk minggu untuk rincian". */
  petunjuk?: string
}

export function GrafikTrenPendapatan({
  titik,
  titikAktifKey,
  onPilihTitik,
  ringkasanMetode,
  jumlahPelanggan,
  memuatRingkasan,
  labelTerpilih = 'hari terpilih',
  petunjuk = 'Ketuk hari untuk rincian',
}: Props) {
  const max = Math.max(...titik.map((t) => t.pendapatan), 1)
  const hariPilih = titik.find((t) => t.key === titikAktifKey)
  const satuTitik = titik.length === 1

  const pctTunai =
    ringkasanMetode && ringkasanMetode.total > 0
      ? Math.round((ringkasanMetode.tunai / ringkasanMetode.total) * 100)
      : 0
  const pctQris =
    ringkasanMetode && ringkasanMetode.total > 0
      ? Math.round((ringkasanMetode.qris / ringkasanMetode.total) * 100)
      : 0

  return (
    <div className="flex h-full w-full min-w-0 flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-[18px] font-semibold leading-6 text-[#171717]">
          Tren Pendapatan
        </h2>
        <p className="m-0 text-[11px] text-neutral-500">{petunjuk}</p>
        {hariPilih ? (
          <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-semibold text-[#166534]">
            {labelBucket(hariPilih)} · {singkatRupiah(hariPilih.pendapatan)}
          </span>
        ) : null}
      </div>

      <div
        className="relative grid w-full min-w-0 flex-1 items-end gap-2 border-b border-[#eaecef] pb-6"
        style={{
          minHeight: PLOT_H + 52,
          gridTemplateColumns: `repeat(${Math.max(titik.length, 1)}, minmax(0, 1fr))`,
        }}
      >
        {titik.map((t) => {
          const terpilih = t.key === titikAktifKey
          const tinggi =
            max > 0 ? Math.max(4, Math.round((t.pendapatan / max) * PLOT_H)) : 4
          return (
            <button
              key={t.key}
              type="button"
              aria-pressed={terpilih}
              aria-label={`${labelBucket(t)}, ${formatRupiahF2(t.pendapatan)}`}
              onClick={() => onPilihTitik(t)}
              className={[
                'flex min-w-0 w-full flex-col items-center gap-1.5 bg-transparent px-1.5 py-0',
                satuTitik ? 'col-span-full max-w-[12rem] justify-self-center' : '',
              ].join(' ')}
            >
              {t.pendapatan > 0 ? (
                <span
                  className={`text-[10px] font-semibold tabular-nums ${
                    terpilih ? 'text-[#171717]' : 'text-neutral-500'
                  }`}
                >
                  {singkatRupiah(t.pendapatan)}
                </span>
              ) : (
                <span className="h-3" />
              )}
              <span
                className={[
                  'w-full rounded-t-md',
                  terpilih ? 'bg-[#171717]' : 'bg-neutral-200',
                ].join(' ')}
                style={{ height: tinggi }}
              />
              <span
                className={`text-[11px] font-medium ${
                  terpilih ? 'text-[#171717]' : 'text-neutral-500'
                }`}
              >
                {t.label}
              </span>
            </button>
          )
        })}
      </div>

      <div
        className="mt-4 grid grid-cols-3 gap-3"
        aria-busy={memuatRingkasan || undefined}
      >
        <KotakRingkasan
          label="TUNAI"
          utama={`${pctTunai}%`}
          sekunder={formatRupiahF2(ringkasanMetode?.tunai ?? 0)}
        />
        <KotakRingkasan
          label="QRIS"
          utama={`${pctQris}%`}
          sekunder={formatRupiahF2(ringkasanMetode?.qris ?? 0)}
        />
        <KotakRingkasan
          label="PELANGGAN"
          utama={String(jumlahPelanggan ?? 0)}
          sekunder={labelTerpilih}
        />
      </div>
    </div>
  )
}

function labelBucket(t: TitikTren): string {
  if (t.dari === t.sampai) {
    const d = new Date(`${t.dari}T12:00:00Z`)
    if (Number.isNaN(d.getTime())) return t.dari
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Makassar',
    }).format(d)
  }
  const fmt = (iso: string) => {
    const d = new Date(`${iso}T12:00:00Z`)
    if (Number.isNaN(d.getTime())) return iso
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Makassar',
    }).format(d)
  }
  return `${fmt(t.dari)}–${fmt(t.sampai)}`
}

function KotakRingkasan({
  label,
  utama,
  sekunder,
}: {
  label: string
  utama: string
  sekunder: string
}) {
  return (
    <div className="flex min-h-[60px] flex-col justify-center rounded-xl border border-[#eaecef] px-3.5 py-2.5">
      <span className="text-[10px] font-semibold tracking-wide text-neutral-500">
        {label}
      </span>
      <span className="mt-0.5 text-[15px] font-bold leading-tight text-[#171717]">
        {utama}
      </span>
      <span className="mt-0.5 truncate text-[11px] leading-snug text-neutral-500">
        {sekunder}
      </span>
    </div>
  )
}