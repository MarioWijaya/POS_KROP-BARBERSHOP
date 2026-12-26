import { formatRupiahF2 } from '../../../lib/format'

const HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const PLOT_H = 96

function labelHari(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return iso
  return HARI_SINGKAT[d.getUTCDay()] ?? iso
}

function singkatRupiah(n: number): string {
  if (n >= 1_000_000) return `${Math.round(n / 100_000) / 10}jt`
  if (n >= 1_000) return `${Math.round(n / 1000)}rb`
  return String(n)
}

type Props = {
  titik: { tanggal: string; pendapatan: number }[]
  hariAktif: string
  onHariAktif: (tanggal: string) => void
  ringkasanMetode?: {
    tunai: number
    qris: number
    total: number
  }
  jumlahPelanggan?: number
  memuatRingkasan?: boolean
}

export function GrafikTrenPendapatan({
  titik,
  hariAktif,
  onHariAktif,
  ringkasanMetode,
  jumlahPelanggan,
  memuatRingkasan,
}: Props) {
  const max = Math.max(...titik.map((t) => t.pendapatan), 1)
  const hariPilih = titik.find((t) => t.tanggal === hariAktif)

  const pctTunai =
    ringkasanMetode && ringkasanMetode.total > 0
      ? Math.round((ringkasanMetode.tunai / ringkasanMetode.total) * 100)
      : 0
  const pctQris =
    ringkasanMetode && ringkasanMetode.total > 0
      ? Math.round((ringkasanMetode.qris / ringkasanMetode.total) * 100)
      : 0

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-[18px] font-semibold leading-6 text-[#171717]">
          Tren Pendapatan
        </h2>
        <p className="m-0 text-[11px] text-neutral-500">Ketuk hari untuk rincian</p>
        {hariPilih ? (
          <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-semibold text-[#166534]">
            {formatTanggalPendek(hariPilih.tanggal)} ·{' '}
            {singkatRupiah(hariPilih.pendapatan)}
          </span>
        ) : null}
      </div>

      <div
        className="relative flex items-end gap-[26px] border-b border-[#eaecef] pb-6"
        style={{ minHeight: PLOT_H + 40 }}
      >
        {titik.map((t) => {
          const terpilih = t.tanggal === hariAktif
          const tinggi =
            max > 0 ? Math.max(4, Math.round((t.pendapatan / max) * PLOT_H)) : 4
          return (
            <button
              key={t.tanggal}
              type="button"
              aria-pressed={terpilih}
              aria-label={`${t.tanggal}, ${formatRupiahF2(t.pendapatan)}`}
              onClick={() => onHariAktif(t.tanggal)}
              className="flex flex-col items-center gap-1 bg-transparent p-0"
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
                  'w-[29px] rounded-t-md',
                  terpilih ? 'bg-[#171717]' : 'bg-neutral-200',
                ].join(' ')}
                style={{ height: tinggi }}
              />
              <span
                className={`text-[11px] font-medium ${
                  terpilih ? 'text-[#171717]' : 'text-neutral-500'
                }`}
              >
                {labelHari(t.tanggal)}
              </span>
            </button>
          )
        })}
      </div>

      <div
        className="mt-3 grid grid-cols-3 gap-2"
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
          sekunder="hari terpilih"
        />
      </div>
    </div>
  )
}

function formatTanggalPendek(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Makassar',
  }).format(d)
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
    <div className="flex h-[52px] flex-col justify-center rounded-xl border border-[#eaecef] px-3">
      <span className="text-[10px] font-semibold tracking-wide text-neutral-500">
        {label}
      </span>
      <span className="text-[14px] font-bold text-[#171717]">{utama}</span>
      <span className="truncate text-[10px] text-neutral-500">{sekunder}</span>
    </div>
  )
}