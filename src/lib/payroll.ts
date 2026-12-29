import { supabase } from './supabase'
import type { Database } from '../types/database'
import { toInt } from './format'

export type JenisKomisi = Database['public']['Enums']['jenis_komisi']
export type ModeKomisi = Database['public']['Enums']['mode_komisi']
export type StatusPembayaran = Database['public']['Enums']['status_pembayaran']
export type AturanKomisi = Database['public']['Tables']['aturan_komisi']['Row']

/** UUID placeholder untuk pratinjau aturan default (selaras pola `fn_aturan_berlaku`). */
export const SASARAN_DEFAULT_KOMISI = '00000000-0000-4000-8000-000000000000'

export type RekapPayrollRow = {
  barber_id: string
  nama: string
  gaji_pokok: number
  komisi_layanan: number
  komisi_produk: number
  total: number
  status: StatusPembayaran
  tanggal_bayar: string | null
}

export type PratinjauDampakRow = {
  barber_id: string
  nama: string
  komisi_lama: number
  komisi_baru: number
  selisih: number
}

export type KomisiTransaksiRow = Database['public']['Tables']['komisi_transaksi']['Row'] & {
  barber: { nama: string } | null
  transaksi: { kode: string; tanggal: string; status: string } | null
}

export const LABEL_STATUS_PEMBAYARAN: Record<StatusPembayaran, string> = {
  belum_dibayar: 'Belum dibayar',
  dibayar: 'Dibayar',
}

/** `periode` = tanggal pertama bulan (YYYY-MM-01). */
export function akhirPeriode(periode: string): string {
  const parts = periode.split('-').map(Number)
  const y = parts[0]
  const m = parts[1]
  if (!y || !m) return periode
  const last = new Date(y, m, 0)
  const day = String(last.getDate()).padStart(2, '0')
  const month = String(m).padStart(2, '0')
  return `${y}-${month}-${day}`
}

/** Input `<input type="month" />` (YYYY-MM) → periode RPC. */
export function bulanKePeriode(bulan: string): string {
  if (!bulan) return ''
  return `${bulan}-01`
}

export function periodeKeBulan(periode: string): string {
  return periode.slice(0, 7)
}

export function labelBulan(periode: string): string {
  const [y, m] = periode.split('-').map(Number)
  if (!y || !m) return periode
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Makassar',
  }).format(new Date(y, m - 1, 1))
}

export function validasiOutletPeriode(outletId: string, periode: string): string | null {
  if (!outletId) return 'Pilih cabang.'
  if (!periode || !/^\d{4}-\d{2}-01$/.test(periode)) {
    return 'Periode tidak valid (gunakan bulan).'
  }
  return null
}

export function validasiSetModeKomisi(input: {
  jenis: JenisKomisi
  mode: ModeKomisi
  berlakuMulai: string
  nilai: string
}): { nilai: number; error: string | null } {
  if (!input.berlakuMulai) {
    return { nilai: 0, error: 'Tanggal berlaku wajib diisi.' }
  }
  const n = toInt(input.nilai)
  if (n === null || n < 0) {
    return { nilai: 0, error: 'Nilai harus bilangan bulat ≥ 0.' }
  }
  if (input.mode === 'persen' && n > 100) {
    return { nilai: n, error: 'Persen tidak boleh lebih dari 100.' }
  }
  return { nilai: n, error: null }
}

export async function siapkanPembayaran(
  outletId: string,
  periode: string,
): Promise<void> {
  const validasi = validasiOutletPeriode(outletId, periode)
  if (validasi) throw new Error(validasi)

  const { error } = await supabase.rpc('fn_siapkan_pembayaran', {
    p_outlet: outletId,
    p_periode: periode,
  })
  if (error) throw error
}

export async function muatRekapPayroll(
  outletId: string,
  periode: string,
): Promise<RekapPayrollRow[]> {
  const validasi = validasiOutletPeriode(outletId, periode)
  if (validasi) throw new Error(validasi)

  const { data, error } = await supabase.rpc('fn_rekap_payroll', {
    p_outlet: outletId,
    p_periode: periode,
  })
  if (error) throw error
  return (data ?? []) as RekapPayrollRow[]
}

export async function tandaiDibayar(
  barberId: string,
  periode: string,
  tanggal?: string,
): Promise<void> {
  if (!barberId) throw new Error('Barber tidak valid.')
  if (!periode) throw new Error('Periode wajib diisi.')

  const { error } = await supabase.rpc('fn_tandai_dibayar', {
    p_barber: barberId,
    p_periode: periode,
    ...(tanggal ? { p_tanggal: tanggal } : {}),
  })
  if (error) throw error
}

export async function muatAturanKomisi(): Promise<AturanKomisi[]> {
  const { data, error } = await supabase
    .from('aturan_komisi')
    .select('*')
    .order('jenis')
    .order('berlaku_mulai', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function muatKomisiTransaksi(limit = 100): Promise<KomisiTransaksiRow[]> {
  const { data, error } = await supabase
    .from('komisi_transaksi')
    .select(
      `*,
      barber:barber_id(nama),
      transaksi:transaksi_id(kode, tanggal, status)`,
    )
    .order('dibuat_pada', { ascending: false })
    .limit(limit)
  if (error) throw error
  return (data ?? []) as unknown as KomisiTransaksiRow[]
}

export async function modeAktif(
  jenis: JenisKomisi,
  tanggal: string,
): Promise<ModeKomisi | null> {
  const { data, error } = await supabase.rpc('fn_mode_aktif', {
    p_jenis: jenis,
    p_tanggal: tanggal,
  })
  if (error) throw error
  return data as ModeKomisi | null
}

export async function pratinjauDampak(args: {
  jenis: JenisKomisi
  mode: ModeKomisi
  nilai: number
  periode: string
  sasaranId: string
}): Promise<PratinjauDampakRow[]> {
  const { data, error } = await supabase.rpc('fn_pratinjau_dampak', {
    p_jenis: args.jenis,
    p_mode: args.mode,
    p_nilai: args.nilai,
    p_periode: args.periode,
    p_sasaran: args.sasaranId,
  })
  if (error) throw error
  return (data ?? []) as PratinjauDampakRow[]
}

export async function setModeKomisi(args: {
  jenis: JenisKomisi
  mode: ModeKomisi
  berlakuMulai: string
  nilaiDefault: number
}): Promise<number> {
  const { data, error } = await supabase.rpc('fn_set_mode_komisi', {
    p_jenis: args.jenis,
    p_mode: args.mode,
    p_berlaku_mulai: args.berlakuMulai,
    p_nilai_default: args.nilaiDefault,
  })
  if (error) throw error
  return data as number
}

function tanggalSehariSebelum(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

function rpcFungsiBelumAda(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  const row = error as { code?: string; message?: string }
  if (row.code === 'PGRST202') return true
  const msg = row.message ?? ''
  return (
    msg.includes('schema cache') ||
    msg.includes('Could not find the function')
  )
}

async function setKomisiSasaranLewatTabel(args: {
  jenis: JenisKomisi
  sasaranId: string
  mode: ModeKomisi
  berlakuMulai: string
  nilai: number
  label?: string | null
}): Promise<number> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: kandidat, error: bacaErr } = await supabase
    .from('aturan_komisi')
    .select('id, berlaku_mulai, berlaku_sampai')
    .eq('jenis', args.jenis)
    .eq('sasaran_id', args.sasaranId)

  if (bacaErr) throw bacaErr

  const rows = kandidat ?? []
  const samaTanggal = rows.find((r) => r.berlaku_mulai === args.berlakuMulai)
  const sampai = tanggalSehariSebelum(args.berlakuMulai)

  // Tutup aturan lama yang masih berlaku terbuka sebelum tanggal baru.
  for (const row of rows) {
    if (row.id === samaTanggal?.id) continue
    if (row.berlaku_mulai >= args.berlakuMulai) continue
    if (
      row.berlaku_sampai !== null &&
      row.berlaku_sampai < args.berlakuMulai
    ) {
      continue
    }
    const { error: tutupErr } = await supabase
      .from('aturan_komisi')
      .update({ berlaku_sampai: sampai })
      .eq('id', row.id)
    if (tutupErr) throw tutupErr
  }

  const kolom = {
    mode: args.mode,
    nominal: args.mode === 'nominal' ? args.nilai : null,
    persen: args.mode === 'persen' ? args.nilai : null,
    label: (args.label ?? '').trim() || 'Override',
    perlu_review: false,
  }

  if (samaTanggal) {
    const { error: updErr } = await supabase
      .from('aturan_komisi')
      .update(kolom)
      .eq('id', samaTanggal.id)
    if (updErr) throw updErr
    return args.nilai
  }

  const { error: insErr } = await supabase
    .from('aturan_komisi')
    .insert({
      jenis: args.jenis,
      sasaran_id: args.sasaranId,
      berlaku_mulai: args.berlakuMulai,
      dicatat_oleh: user?.id ?? null,
      ...kolom,
    })
    .select('id')
    .single()
  if (insErr) throw insErr

  return args.nilai
}

/** Aturan khusus per layanan/produk (mengisi `sasaran_id`). */
export async function setKomisiSasaran(args: {
  jenis: JenisKomisi
  sasaranId: string
  mode: ModeKomisi
  berlakuMulai: string
  nilai: number
  label?: string | null
}): Promise<number> {
  try {
    const { data, error } = await supabase.rpc('fn_set_komisi_sasaran', {
      p_jenis: args.jenis,
      p_sasaran_id: args.sasaranId,
      p_mode: args.mode,
      p_berlaku_mulai: args.berlakuMulai,
      p_nilai: args.nilai,
      p_label: args.label ?? null,
    })
    if (!error) return data as number
    if (!rpcFungsiBelumAda(error)) throw error
  } catch (err) {
    if (!rpcFungsiBelumAda(err)) throw err
  }
  return setKomisiSasaranLewatTabel(args)
}

export type PeriodeKomisiRingkas = 'hari' | 'minggu' | 'bulan'

export type RekapKomisiBarberRow = {
  barber_id: string
  nama: string
  kontak: string | null
  jumlah_layanan: number
  omzet: number
  /** Komisi dari layanan (jenis = 'layanan'), jumlah nominal. */
  komisi_layanan: number
  /** Komisi dari produk (jenis = 'produk'), jumlah nominal. */
  komisi_produk: number
  total_komisi: number
}

export function rentangPeriodeKomisi(
  periode: PeriodeKomisiRingkas,
  hariIni: string,
): { dari: string; sampai: string; label: string } {
  const [y, m, d] = hariIni.split('-').map(Number)
  const base = new Date(y!, (m ?? 1) - 1, d ?? 1)

  if (periode === 'hari') {
    return { dari: hariIni, sampai: hariIni, label: 'hari ini' }
  }

  if (periode === 'minggu') {
    const awal = new Date(base)
    awal.setDate(awal.getDate() - 6)
    const pad = (n: number) => String(n).padStart(2, '0')
    const dari = `${awal.getFullYear()}-${pad(awal.getMonth() + 1)}-${pad(awal.getDate())}`
    return { dari, sampai: hariIni, label: 'minggu ini' }
  }

  const dari = `${y}-${String(m).padStart(2, '0')}-01`
  return { dari, sampai: hariIni, label: 'bulan ini' }
}

export async function muatRekapKomisiBarber(args: {
  outletId: string
  dari: string
  sampai: string
}): Promise<RekapKomisiBarberRow[]> {
  const { data, error } = await supabase
    .from('komisi_transaksi')
    .select(
      `
      nilai_komisi,
      jenis,
      barber_id,
      transaksi_id,
      barber:barber_id(nama, kontak),
      transaksi:transaksi_id(tanggal, total, outlet_id, status)`,
    )
    .eq('dibatalkan', false)
    .limit(3000)
  if (error) throw error

  type Row = (typeof data)[number]
  const map = new Map<
    string,
    {
      nama: string
      kontak: string | null
      layanan: number
      komisiLayanan: number
      komisiProduk: number
      omzetByTx: Map<string, number>
    }
  >()

  for (const row of (data ?? []) as Row[]) {
    const tx = row.transaksi as {
      tanggal: string
      total: number
      outlet_id: string
      status: string
    } | null
    if (!tx || tx.status !== 'selesai') continue
    if (args.outletId && tx.outlet_id !== args.outletId) continue
    if (tx.tanggal < args.dari || tx.tanggal > args.sampai) continue

    const barber = row.barber as { nama: string; kontak: string | null } | null
    const id = row.barber_id
    let bucket = map.get(id)
    if (!bucket) {
      bucket = {
        nama: barber?.nama ?? 'Barber',
        kontak: barber?.kontak ?? null,
        layanan: 0,
        komisiLayanan: 0,
        komisiProduk: 0,
        omzetByTx: new Map(),
      }
      map.set(id, bucket)
    }
    if (row.jenis === 'layanan') {
      bucket.layanan += 1
      bucket.komisiLayanan += row.nilai_komisi
    } else if (row.jenis === 'produk') {
      bucket.komisiProduk += row.nilai_komisi
    }
    if (!bucket.omzetByTx.has(row.transaksi_id)) {
      bucket.omzetByTx.set(row.transaksi_id, tx.total)
    }
  }

  return [...map.entries()]
    .map(([barber_id, b]) => {
      const omzet = [...b.omzetByTx.values()].reduce((s, n) => s + n, 0)
      return {
        barber_id,
        nama: b.nama,
        kontak: b.kontak,
        jumlah_layanan: b.layanan,
        omzet,
        komisi_layanan: b.komisiLayanan,
        komisi_produk: b.komisiProduk,
        total_komisi: b.komisiLayanan + b.komisiProduk,
      }
    })
    .sort((a, b) => b.total_komisi - a.total_komisi)
}

export async function muatDaftarProdukKomisi(): Promise<{ id: string; nama: string }[]> {
  const { data, error } = await supabase
    .from('produk')
    .select('id, nama')
    .eq('aktif', true)
    .order('nama')
  if (error) throw error
  return data ?? []
}

export function teksRekapWhatsApp(
  namaOutlet: string,
  periode: string,
  baris: RekapPayrollRow[],
): string {
  const lines = [
    `Rekap Payroll & Komisi — ${namaOutlet}`,
    `Periode: ${labelBulan(periode)}`,
    '',
  ]
  for (const row of baris) {
    lines.push(
      `${row.nama}`,
      `  Gaji pokok: Rp${row.gaji_pokok.toLocaleString('id-ID')}`,
      `  Komisi layanan: Rp${row.komisi_layanan.toLocaleString('id-ID')}`,
      `  Komisi produk: Rp${row.komisi_produk.toLocaleString('id-ID')}`,
      `  Total: Rp${row.total.toLocaleString('id-ID')} (${LABEL_STATUS_PEMBAYARAN[row.status]})`,
      '',
    )
  }
  return lines.join('\n').trim()
}

export function linkRiwayatDariPayroll(args: {
  barberId: string
  outletId: string
  periode: string
}): string {
  const params = new URLSearchParams({
    barberId: args.barberId,
    outletId: args.outletId,
    tanggalDari: args.periode,
    tanggalSampai: akhirPeriode(args.periode),
  })
  return `/riwayat?${params.toString()}`
}