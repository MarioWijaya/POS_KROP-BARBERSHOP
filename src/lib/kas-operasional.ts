import { supabase } from './supabase'
import type { Database } from '../types/database'
import { toInt } from './format'

export type PengeluaranRow = Database['public']['Tables']['pengeluaran']['Row']
export type TutupKasRow = Database['public']['Tables']['tutup_kas']['Row']

export type FilterPengeluaran = {
  tanggalDari: string
  tanggalSampai: string
  outletId: string
}

export type FormPengeluaran = {
  kategori: string
  nominal: string
  catatan: string
  tanggal: string
  outletId: string
}

export type FormTutupKas = {
  tanggal: string
  outletId: string
  tunaiDihitung: string
  catatan: string
}

export const KATEGORI_PENGELUARAN_SUGGEST = [
  'Bekal & kebutuhan',
  'Listrik & utilitas',
  'Kebersihan',
  'Transport',
  'Lainnya',
] as const

export function validasiFilterPengeluaran(filter: FilterPengeluaran): string | null {
  if (
    filter.tanggalDari &&
    filter.tanggalSampai &&
    filter.tanggalDari > filter.tanggalSampai
  ) {
    return 'Tanggal "dari" tidak boleh setelah tanggal "sampai".'
  }
  return null
}

/** Selaras constraint `pengeluaran_nominal_check`: nominal harus bulat > 0. */
export function validasiPengeluaran(
  form: FormPengeluaran,
  isPemilik: boolean,
): string | null {
  if (!form.kategori.trim()) {
    return 'Kategori wajib diisi.'
  }
  const nominal = toInt(form.nominal)
  if (nominal === null || nominal <= 0) {
    return 'Nominal harus angka bulat rupiah lebih dari 0.'
  }
  if (!form.tanggal) {
    return 'Tanggal wajib diisi.'
  }
  if (isPemilik && !form.outletId) {
    return 'Pilih cabang.'
  }
  return null
}

/** Selaras mockup Tutup Kas.pdf — toleransi selisih laci. */
export const TOLERANSI_SELISIH_LACI = 5_000

export function selisihLaciCocok(selisih: number): boolean {
  return Math.abs(selisih) <= TOLERANSI_SELISIH_LACI
}

export function validasiTutupKas(
  form: FormTutupKas,
  isPemilik: boolean,
  opts?: { perkiraanTunai?: number },
): string | null {
  if (!form.tanggal) {
    return 'Tanggal tutup kas wajib diisi.'
  }
  if (isPemilik && !form.outletId) {
    return 'Pilih cabang.'
  }
  const tunai = toInt(form.tunaiDihitung)
  if (tunai === null || tunai < 0) {
    return 'Tunai dihitung harus angka bulat rupiah (boleh 0).'
  }
  if (opts?.perkiraanTunai != null) {
    const selisih = tunai - opts.perkiraanTunai
    if (!selisihLaciCocok(selisih) && !form.catatan.trim()) {
      return 'Catatan wajib diisi jika ada selisih di luar toleransi.'
    }
  }
  return null
}

export function pesanGalatKas(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: string }).code === '23505'
  ) {
    return 'Tutup kas untuk cabang dan tanggal ini sudah ada. Muat ulang untuk melihat data.'
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: string }).code === '23514'
  ) {
    return 'Nominal tidak valid. Gunakan nilai bulat lebih dari 0 untuk pengeluaran.'
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: string }).code === '42501'
  ) {
    return 'Anda tidak berhak mencatat untuk cabang ini (RLS).'
  }
  if (error instanceof Error) return error.message
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as { message: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message
  }
  return 'Terjadi kesalahan. Silakan coba lagi.'
}

export async function muatDaftarPengeluaran(
  filter: FilterPengeluaran,
): Promise<
  (PengeluaranRow & {
    outlet: { nama: string } | null
    pencatat: { nama: string } | null
  })[]
> {
  let q = supabase
    .from('pengeluaran')
    .select(
      '*, outlet:outlet_id(nama), pencatat:dicatat_oleh(nama)',
    )
    .gte('tanggal', filter.tanggalDari)
    .lte('tanggal', filter.tanggalSampai)
    .order('tanggal', { ascending: false })
    .order('dibuat_pada', { ascending: false })

  if (filter.outletId) {
    q = q.eq('outlet_id', filter.outletId)
  }

  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as unknown as (PengeluaranRow & {
    outlet: { nama: string } | null
    pencatat: { nama: string } | null
  })[]
}

export async function simpanPengeluaran(
  form: FormPengeluaran,
  outletKasir: string | null,
): Promise<PengeluaranRow> {
  const nominal = toInt(form.nominal)!
  const outletId = outletKasir ?? form.outletId

  const { data, error } = await supabase
    .from('pengeluaran')
    .insert({
      outlet_id: outletId,
      kategori: form.kategori.trim(),
      nominal,
      catatan: form.catatan.trim() || null,
      tanggal: form.tanggal,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

/** Perkiraan indikatif di UI (sumber kebenaran tetap kolom `perkiraan_tunai` saat tutup kas disimpan). */
export async function hitungIndikatifPerkiraanTunai(
  outletId: string,
  tanggal: string,
): Promise<{ tunaiTransaksi: number; pengeluaran: number; indikatif: number }> {
  const [txRes, pgRes] = await Promise.all([
    supabase
      .from('transaksi')
      .select('total, metode_bayar, status')
      .eq('outlet_id', outletId)
      .eq('tanggal', tanggal)
      .eq('status', 'selesai'),
    supabase
      .from('pengeluaran')
      .select('nominal')
      .eq('outlet_id', outletId)
      .eq('tanggal', tanggal),
  ])
  if (txRes.error) throw txRes.error
  if (pgRes.error) throw pgRes.error

  const tunaiTransaksi = (txRes.data ?? [])
    .filter((row) => row.metode_bayar === 'tunai')
    .reduce((sum, row) => sum + row.total, 0)
  const pengeluaran = (pgRes.data ?? []).reduce(
    (sum, row) => sum + row.nominal,
    0,
  )
  return {
    tunaiTransaksi,
    pengeluaran,
    indikatif: tunaiTransaksi - pengeluaran,
  }
}

export async function muatDaftarTutupKas(
  filter: FilterPengeluaran,
): Promise<
  (TutupKasRow & { outlet: { nama: string } | null })[]
> {
  let q = supabase
    .from('tutup_kas')
    .select('*, outlet:outlet_id(nama)')
    .gte('tanggal', filter.tanggalDari)
    .lte('tanggal', filter.tanggalSampai)
    .order('tanggal', { ascending: false })

  if (filter.outletId) {
    q = q.eq('outlet_id', filter.outletId)
  }

  const { data, error } = await q
  if (error) throw error
  return (data ?? []) as unknown as (TutupKasRow & {
    outlet: { nama: string } | null
  })[]
}

export async function muatTutupKasHari(
  outletId: string,
  tanggal: string,
): Promise<TutupKasRow | null> {
  const { data, error } = await supabase
    .from('tutup_kas')
    .select('*')
    .eq('outlet_id', outletId)
    .eq('tanggal', tanggal)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function simpanTutupKas(
  form: FormTutupKas,
  outletKasir: string | null,
): Promise<TutupKasRow> {
  const tunai = toInt(form.tunaiDihitung)!
  const outletId = outletKasir ?? form.outletId

  // Kolom `perkiraan_tunai` wajib dikirim: database menghitung `selisih` dari
  // `tunai_dihitung - perkiraan_tunai`. Bila tidak dikirim, default 0 membuat
  // selisih selalu sebesar uang tunai walau angka di laci cocok.
  const perkiraan = await hitungIndikatifPerkiraanTunai(outletId, form.tanggal)

  const { data, error } = await supabase
    .from('tutup_kas')
    .insert({
      outlet_id: outletId,
      tanggal: form.tanggal,
      tunai_dihitung: tunai,
      perkiraan_tunai: perkiraan.indikatif,
      catatan: form.catatan.trim() || null,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export function kelasSelisih(selisih: number): string {
  if (selisihLaciCocok(selisih)) {
    return 'text-[#0f6430] bg-[#ddfbe9] border-emerald-200'
  }
  return 'text-amber-900 bg-amber-50 border-amber-300'
}