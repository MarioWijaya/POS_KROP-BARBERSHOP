import { hitungIndikatifPerkiraanTunai } from './kas-operasional'
import { supabase } from './supabase'
import { hariIniWita } from './format'
import type { MetodeBayar } from './transaksi'
import type { FilterRiwayat, StatusTransaksi } from './riwayat'

export type FilterPeriode = {
  tanggalDari: string
  tanggalSampai: string
  outletId: string
}

export type RingkasanPenjualan = {
  pendapatan: number
  jumlahTransaksi: number
  jumlahPelanggan: number
  rataRata: number
}

export type BarisBreakdown = {
  id: string
  nama: string
  qty: number
  nilai: number
}

export type PeriodeDashboard = 'hari' | '7' | '30'

/**
 * Rentang tanggal untuk KPI dashboard (inklusif, WITA YYYY-MM-DD):
 * hari = hari ini saja; 7 = Senin–Minggu minggu ini;
 * 30 = 4 minggu (Senin–Minggu) termasuk minggu ini.
 */
export function filterPeriodeDashboard(
  preset: PeriodeDashboard,
  outletId: string,
  akhir: string = hariIniWita(),
): FilterPeriode {
  const fmt = (d: Date) => d.toISOString().slice(0, 10)

  if (preset === 'hari') {
    return { tanggalDari: akhir, tanggalSampai: akhir, outletId }
  }

  const end = new Date(`${akhir}T00:00:00Z`)
  const hariMinggu = end.getUTCDay() // 0 = Minggu, 1 = Senin, ...
  const selisihSenin = (hariMinggu + 6) % 7
  const senin = new Date(end)
  senin.setUTCDate(senin.getUTCDate() - selisihSenin)
  const minggu = new Date(senin)
  minggu.setUTCDate(minggu.getUTCDate() + 6)

  if (preset === '7') {
    return { tanggalDari: fmt(senin), tanggalSampai: fmt(minggu), outletId }
  }

  const mulai = new Date(senin)
  mulai.setUTCDate(mulai.getUTCDate() - 21)
  return { tanggalDari: fmt(mulai), tanggalSampai: fmt(minggu), outletId }
}

type AktivitasMentah = {
  id: string
  kode: string
  tanggal: string
  waktu: string
  total: number
  status: StatusTransaksi
  metode_bayar: MetodeBayar
  pelanggan: { nama: string } | null
  item_transaksi: {
    nama_saat_itu: string
    jumlah: number
    barber: { nama: string } | null
  }[]
}

export type RingkasanDashboard = {
  tanggal: string
  tanggalDari: string
  tanggalSampai: string
  penjualan: RingkasanPenjualan
  komisiHariIni: number | null
  perKursi: { outletId: string; nama: string; kursi: number; pendapatan: number; perKursi: number }[]
  aktivitas: {
    id: string
    kode: string
    tanggal: string
    waktu: string
    total: number
    status: StatusTransaksi
    metode_bayar: MetodeBayar
    layananProduk: string
    pelangganNama: string
    barberNama: string
  }[]
  pembanding: RingkasanPenjualan | null
  /** Perkiraan tunai di laci (tunai selesai − pengeluaran); hanya jika satu cabang jelas. */
  kasIndikatif: {
    tunaiTransaksi: number
    pengeluaran: number
    indikatif: number
  } | null
}

const TX_SELESAI = 'selesai'

export function validasiFilterPeriode(filter: FilterPeriode): string | null {
  if (!filter.tanggalDari || !filter.tanggalSampai) {
    return 'Tanggal dari dan sampai wajib diisi.'
  }
  if (filter.tanggalDari > filter.tanggalSampai) {
    return 'Tanggal "dari" tidak boleh setelah tanggal "sampai".'
  }
  return null
}

/** Hitung jumlah hari inklusif (YYYY-MM-DD). */
export function panjangHari(dari: string, sampai: string): number {
  const a = new Date(`${dari}T00:00:00Z`).getTime()
  const b = new Date(`${sampai}T00:00:00Z`).getTime()
  if (Number.isNaN(a) || Number.isNaN(b)) return 1
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1)
}

/** Periode sebelumnya dengan panjang hari yang sama, berakhir sehari sebelum `dari`. */
export function periodeSebelumnya(filter: FilterPeriode): FilterPeriode {
  const hari = panjangHari(filter.tanggalDari, filter.tanggalSampai)
  const mulaiSebelum = new Date(`${filter.tanggalDari}T00:00:00Z`)
  mulaiSebelum.setUTCDate(mulaiSebelum.getUTCDate() - hari)
  const akhirSebelum = new Date(`${filter.tanggalDari}T00:00:00Z`)
  akhirSebelum.setUTCDate(akhirSebelum.getUTCDate() - 1)
  const fmt = (d: Date) => d.toISOString().slice(0, 10)
  return {
    tanggalDari: fmt(mulaiSebelum),
    tanggalSampai: fmt(akhirSebelum),
    outletId: filter.outletId,
  }
}

export function linkKeRiwayat(
  args: Partial<FilterRiwayat> & { tanggalDari: string; tanggalSampai: string },
): string {
  const params = new URLSearchParams()
  params.set('tanggalDari', args.tanggalDari)
  params.set('tanggalSampai', args.tanggalSampai)
  if (args.outletId) params.set('outletId', args.outletId)
  if (args.barberId) params.set('barberId', args.barberId)
  if (args.layananId) params.set('layananId', args.layananId)
  if (args.produkId) params.set('produkId', args.produkId)
  if (args.metode) params.set('metode', args.metode)
  if (args.status) params.set('status', args.status)
  return `/riwayat?${params.toString()}`
}

function ringkasanDariTransaksi(
  rows: { total: number; pelanggan_id: string | null }[],
): RingkasanPenjualan {
  let pendapatan = 0
  const pelanggan = new Set<string>()
  for (const row of rows) {
    pendapatan += row.total
    if (row.pelanggan_id) pelanggan.add(row.pelanggan_id)
  }
  const jumlahTransaksi = rows.length
  const jumlahPelanggan = pelanggan.size
  const rataRata =
    jumlahTransaksi > 0 ? Math.round(pendapatan / jumlahTransaksi) : 0
  return { pendapatan, jumlahTransaksi, jumlahPelanggan, rataRata }
}

async function muatTransaksiSelesai(filter: FilterPeriode) {
  let query = supabase
    .from('transaksi')
    .select('id, total, pelanggan_id, outlet_id, tanggal, kode, waktu, status, metode_bayar')
    .eq('status', TX_SELESAI)
    .gte('tanggal', filter.tanggalDari)
    .lte('tanggal', filter.tanggalSampai)

  if (filter.outletId) query = query.eq('outlet_id', filter.outletId)

  const { data, error } = await query
  if (error) throw error
  return data ?? []
}

export async function muatRingkasanPenjualan(
  filter: FilterPeriode,
): Promise<RingkasanPenjualan> {
  const rows = await muatTransaksiSelesai(filter)
  return ringkasanDariTransaksi(rows)
}

export async function muatKomisiPeriode(
  filter: FilterPeriode,
): Promise<number | null> {
  let txQuery = supabase
    .from('transaksi')
    .select('id')
    .eq('status', TX_SELESAI)
    .gte('tanggal', filter.tanggalDari)
    .lte('tanggal', filter.tanggalSampai)
  if (filter.outletId) txQuery = txQuery.eq('outlet_id', filter.outletId)
  const { data: txRows, error: txErr } = await txQuery
  if (txErr) {
    if ((txErr as { code?: string }).code === '42501') return null
    throw txErr
  }
  const ids = (txRows ?? []).map((r) => r.id)
  if (ids.length === 0) return 0

  const { data, error } = await supabase
    .from('komisi_transaksi')
    .select('nilai_komisi')
    .eq('dibatalkan', false)
    .in('transaksi_id', ids)

  if (error) {
    if ((error as { code?: string }).code === '42501') return null
    throw error
  }
  return (data ?? []).reduce((s, r) => s + r.nilai_komisi, 0)
}

export async function muatRingkasanMetodeBayar(
  filter: FilterPeriode,
): Promise<{
  tunai: number
  qris: number
  transfer: number
  kartu: number
  total: number
}> {
  const rows = await muatTransaksiSelesai(filter)
  const acc = { tunai: 0, qris: 0, transfer: 0, kartu: 0, total: 0 }
  for (const row of rows) {
    acc.total += row.total
    if (row.metode_bayar === 'tunai') acc.tunai += row.total
    else if (row.metode_bayar === 'qris') acc.qris += row.total
    else if (row.metode_bayar === 'transfer') acc.transfer += row.total
    else if (row.metode_bayar === 'kartu') acc.kartu += row.total
  }
  return acc
}

export type RincianMetodeBayar = {
  tunai: { jumlah: number; nominal: number }
  qris: { jumlah: number; nominal: number }
  transfer: { jumlah: number; nominal: number }
  kartu: { jumlah: number; nominal: number }
}

/** Rincian per metode untuk layar Tutup Kas (F5). */
export async function muatRincianMetodeBayar(
  filter: FilterPeriode,
): Promise<RincianMetodeBayar> {
  const rows = await muatTransaksiSelesai(filter)
  const kosong = () => ({ jumlah: 0, nominal: 0 })
  const acc: RincianMetodeBayar = {
    tunai: kosong(),
    qris: kosong(),
    transfer: kosong(),
    kartu: kosong(),
  }
  for (const row of rows) {
    const m = row.metode_bayar
    if (m === 'tunai' || m === 'qris' || m === 'transfer' || m === 'kartu') {
      acc[m].jumlah += 1
      acc[m].nominal += row.total
    }
  }
  return acc
}

export type TitikTren = {
  /** Kunci unik bucket (tanggal mulai bucket). */
  key: string
  /** Label pendek pada sumbu grafik: "Sen".."Min", "Mg 1", atau "Hari ini". */
  label: string
  /** Rentang tanggal bucket (inklusif, YYYY-MM-DD). */
  dari: string
  sampai: string
  pendapatan: number
}

const HARI_SINGKAT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

function namaHari(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return iso
  return HARI_SINGKAT[d.getUTCDay()] ?? iso
}

/**
 * Titik tren pendapatan untuk periode terpilih.
 * - `harian`: satu titik per hari dalam rentang; untuk rentang 1 hari label "Hari ini".
 * - `mingguan`: satu titik per minggu (Senin–Minggu), label "Mg 1", "Mg 2", ...
 */
export async function muatTrenPendapatan(
  outletId: string,
  filter: FilterPeriode,
  mode: 'harian' | 'mingguan' = 'harian',
): Promise<TitikTren[]> {
  const rows = await muatTransaksiSelesai({ ...filter, outletId })
  const fmt = (d: Date) => d.toISOString().slice(0, 10)
  const awal = new Date(`${filter.tanggalDari}T00:00:00Z`)
  const akhir = new Date(`${filter.tanggalSampai}T00:00:00Z`)
  const jumlahHari = Math.max(1, Math.round((akhir.getTime() - awal.getTime()) / 86_400_000) + 1)
  const satuHari = filter.tanggalDari === filter.tanggalSampai

  const buckets: { key: string; label: string; dari: string; sampai: string }[] = []

  if (mode === 'mingguan') {
    for (let i = 0; i < jumlahHari; i += 7) {
      const mulai = new Date(awal)
      mulai.setUTCDate(mulai.getUTCDate() + i)
      const selesai = new Date(mulai)
      selesai.setUTCDate(selesai.getUTCDate() + 6)
      const sampai = selesai > akhir ? akhir : selesai
      buckets.push({
        key: fmt(mulai),
        label: `Mg ${Math.floor(i / 7) + 1}`,
        dari: fmt(mulai),
        sampai: fmt(sampai),
      })
    }
  } else {
    for (let i = 0; i < jumlahHari; i++) {
      const d = new Date(awal)
      d.setUTCDate(d.getUTCDate() + i)
      const iso = fmt(d)
      buckets.push({
        key: iso,
        label: satuHari ? 'Hari ini' : namaHari(iso),
        dari: iso,
        sampai: iso,
      })
    }
  }

  return buckets.map((b) => ({
    ...b,
    pendapatan: rows.reduce(
      (sum, row) =>
        row.tanggal >= b.dari && row.tanggal <= b.sampai ? sum + row.total : sum,
      0,
    ),
  }))
}

export async function muatDashboard(args: {
  outletId: string
  tanggal?: string
  tanggalDari?: string
  tanggalSampai?: string
  bandingkan?: boolean
  muatKomisi?: boolean
}): Promise<RingkasanDashboard> {
  const tanggalSampai = args.tanggalSampai ?? args.tanggal ?? hariIniWita()
  const tanggalDari = args.tanggalDari ?? tanggalSampai
  const filter: FilterPeriode = {
    tanggalDari,
    tanggalSampai,
    outletId: args.outletId,
  }
  const hariIni = hariIniWita()

  const [txHari, outletRes, aktivitasRes, komisi, pembandingTx, kasIndikatif] =
    await Promise.all([
      muatTransaksiSelesai(filter),
      supabase
        .from('outlet')
        .select('id, nama, jumlah_kursi, aktif')
        .eq('aktif', true)
        .order('nama'),
      (() => {
        const pilihAktivitas =
          'id, kode, tanggal, waktu, total, status, metode_bayar, ' +
          'pelanggan:pelanggan_id(nama), ' +
          'item_transaksi(nama_saat_itu, jumlah, barber:barber_id(nama))'
        let q = supabase
          .from('transaksi')
          .select(pilihAktivitas)
          .order('waktu', { ascending: false })
          .limit(12)
        if (args.outletId) q = q.eq('outlet_id', args.outletId)
        q = q.gte('tanggal', tanggalDari).lte('tanggal', tanggalSampai)
        return q
      })(),
      args.muatKomisi ? muatKomisiPeriode(filter) : Promise.resolve(null),
      args.bandingkan
        ? muatTransaksiSelesai(periodeSebelumnya(filter))
        : Promise.resolve(null),
      args.outletId
        ? hitungIndikatifPerkiraanTunai(args.outletId, hariIni)
        : Promise.resolve(null),
    ])

  if (outletRes.error) throw outletRes.error
  if (aktivitasRes.error) throw aktivitasRes.error

  const penjualan = ringkasanDariTransaksi(txHari)
  const perOutlet = new Map<string, number>()
  for (const row of txHari) {
    perOutlet.set(row.outlet_id, (perOutlet.get(row.outlet_id) ?? 0) + row.total)
  }

  const outlets = outletRes.data ?? []
  const perKursi = outlets
    .filter((o) => !args.outletId || o.id === args.outletId)
    .map((o) => {
      const pendapatan = perOutlet.get(o.id) ?? 0
      const kursi = Math.max(1, o.jumlah_kursi)
      return {
        outletId: o.id,
        nama: o.nama,
        kursi: o.jumlah_kursi,
        pendapatan,
        perKursi: Math.round(pendapatan / kursi),
      }
    })

  return {
    tanggal: tanggalSampai,
    tanggalDari,
    tanggalSampai,
    penjualan,
    komisiHariIni: komisi,
    perKursi,
    aktivitas: (
      (aktivitasRes.data ?? []) as unknown as AktivitasMentah[]
    ).map((r) => {
      const items = r.item_transaksi ?? []
      const namaBarber = new Set<string>()
      for (const item of items) {
        if (item.barber?.nama) namaBarber.add(item.barber.nama)
      }
      return {
        id: r.id,
        kode: r.kode,
        tanggal: r.tanggal,
        waktu: r.waktu,
        total: r.total,
        status: r.status,
        metode_bayar: r.metode_bayar,
        layananProduk:
          items.length > 0
            ? items
                .map(
                  (i) =>
                    `${i.nama_saat_itu}${i.jumlah > 1 ? ` ×${i.jumlah}` : ''}`,
                )
                .join(', ')
            : '—',
        pelangganNama: r.pelanggan?.nama ?? 'Walk-in',
        barberNama: namaBarber.size > 0 ? [...namaBarber].join(', ') : '—',
      }
    }),
    pembanding: pembandingTx ? ringkasanDariTransaksi(pembandingTx) : null,
    kasIndikatif,
  }
}

type ItemAgg = {
  barber_id: string | null
  layanan_id: string | null
  produk_id: string | null
  jenis: string
  jumlah: number
  nilai: number
  nama_saat_itu: string
  barber: { nama: string } | null
}

export async function muatLaporanItem(filter: FilterPeriode): Promise<{
  barber: BarisBreakdown[]
  layanan: BarisBreakdown[]
  produk: BarisBreakdown[]
}> {
  let query = supabase
    .from('transaksi')
    .select(
      `id, item_transaksi(jenis, jumlah, nilai, layanan_id, produk_id, barber_id, nama_saat_itu, barber:barber_id(nama))`,
    )
    .eq('status', TX_SELESAI)
    .gte('tanggal', filter.tanggalDari)
    .lte('tanggal', filter.tanggalSampai)

  if (filter.outletId) query = query.eq('outlet_id', filter.outletId)

  const { data, error } = await query
  if (error) throw error

  const barberMap = new Map<string, BarisBreakdown>()
  const layananMap = new Map<string, BarisBreakdown>()
  const produkMap = new Map<string, BarisBreakdown>()

  for (const tx of data ?? []) {
    const items = (tx as { item_transaksi: ItemAgg[] }).item_transaksi ?? []
    for (const item of items) {
      if (item.barber_id) {
        const key = item.barber_id
        const nama = item.barber?.nama ?? 'Barber'
        const cur = barberMap.get(key) ?? { id: key, nama, qty: 0, nilai: 0 }
        cur.qty += item.jumlah
        cur.nilai += item.nilai
        barberMap.set(key, cur)
      }
      if (item.jenis === 'layanan' && item.layanan_id) {
        const key = item.layanan_id
        const cur = layananMap.get(key) ?? {
          id: key,
          nama: item.nama_saat_itu,
          qty: 0,
          nilai: 0,
        }
        cur.qty += item.jumlah
        cur.nilai += item.nilai
        layananMap.set(key, cur)
      }
      if (item.jenis === 'produk' && item.produk_id) {
        const key = item.produk_id
        const cur = produkMap.get(key) ?? {
          id: key,
          nama: item.nama_saat_itu,
          qty: 0,
          nilai: 0,
        }
        cur.qty += item.jumlah
        cur.nilai += item.nilai
        produkMap.set(key, cur)
      }
    }
  }

  const sortNilai = (a: BarisBreakdown, b: BarisBreakdown) => b.nilai - a.nilai
  return {
    barber: [...barberMap.values()].sort(sortNilai),
    layanan: [...layananMap.values()].sort(sortNilai),
    produk: [...produkMap.values()].sort(sortNilai),
  }
}

export async function muatRingkasanLaporan(filter: FilterPeriode) {
  const sebelum = periodeSebelumnya(filter)
  const [sekarang, lalu, komisi, item] = await Promise.all([
    muatRingkasanPenjualan(filter),
    muatRingkasanPenjualan(sebelum),
    muatKomisiPeriode(filter),
    muatLaporanItem(filter),
  ])
  return { sekarang, lalu, komisi, item, sebelum }
}