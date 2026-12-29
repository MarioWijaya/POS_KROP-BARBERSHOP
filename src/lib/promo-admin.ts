import { supabase } from './supabase'
import type { Database } from '../types/database'
import { formatRupiah, toInt } from './format'
import { promoSedangBerlaku, type Promo } from './transaksi'

export type CakupanPromo = Database['public']['Enums']['cakupan_promo']
export type JalurPromo = Database['public']['Enums']['jalur_promo']
export type JenisPotongan = Database['public']['Enums']['jenis_potongan']
export type PromoInsert = Database['public']['Tables']['promo']['Insert']

export type FormPromo = {
  id: string | null
  nama: string
  kode: string
  jenis_potongan: JenisPotongan
  besaran: string
  cakupan: CakupanPromo
  jalur: JalurPromo
  mulai: string
  berakhir: string
  kuota: string
  outletId: string
  aktif: boolean
}

export const LABEL_CAKUPAN: Record<CakupanPromo, string> = {
  semua_layanan: 'Semua layanan',
  layanan_tertentu: 'Layanan tertentu',
  semua_produk: 'Semua produk',
}

export const LABEL_JALUR: Record<JalurPromo, string> = {
  preset: 'Preset (kartu kasir)',
  kode: 'Kode saja',
  keduanya: 'Preset + kode',
}

export function formatBesaranPromo(
  jenis: JenisPotongan,
  besaran: number,
): string {
  if (jenis === 'persen') return `${besaran}%`
  return formatRupiah(besaran)
}

export function statusTampilanPromo(promo: Promo): {
  label: string
  kelas: string
} {
  if (!promo.aktif) {
    return {
      label: 'Nonaktif',
      kelas: 'bg-neutral-100 text-neutral-600',
    }
  }
  if (promo.kuota !== null && promo.terpakai >= promo.kuota) {
    return {
      label: 'Kuota habis',
      kelas: 'bg-amber-50 text-amber-800',
    }
  }
  const now = new Date()
  if (new Date(promo.mulai).getTime() > now.getTime()) {
    return { label: 'Belum mulai', kelas: 'bg-blue-50 text-blue-700' }
  }
  if (
    promo.berakhir !== null &&
    new Date(promo.berakhir).getTime() < now.getTime()
  ) {
    return { label: 'Berakhir', kelas: 'bg-neutral-100 text-neutral-600' }
  }
  if (promoSedangBerlaku(promo, promo.outlet_id, now)) {
    return { label: 'Berlaku', kelas: 'bg-emerald-50 text-emerald-800' }
  }
  return { label: 'Tidak berlaku', kelas: 'bg-neutral-100 text-neutral-600' }
}

/** Validasi form — selaras constraint DB (besaran, persen, kode unik, dll.). */
export function validasiFormPromo(
  form: FormPromo,
  layananIds: string[],
  terpakaiSaatIni: number,
): string | null {
  if (!form.nama.trim()) {
    return 'Nama promo wajib diisi.'
  }

  const besaran = toInt(form.besaran)
  if (besaran === null) {
    return 'Besaran harus angka bulat.'
  }
  if (form.jenis_potongan === 'nominal') {
    if (besaran <= 0) {
      return 'Nominal potongan harus lebih dari 0.'
    }
  } else if (besaran < 1 || besaran > 100) {
    return 'Persen potongan harus antara 1 dan 100.'
  }

  if (!form.mulai) {
    return 'Tanggal mulai wajib diisi.'
  }
  if (form.berakhir && form.berakhir < form.mulai) {
    return 'Tanggal berakhir tidak boleh sebelum tanggal mulai.'
  }

  const butuhKode = form.jalur === 'kode' || form.jalur === 'keduanya'
  const kodeNorm = form.kode.trim().toUpperCase()
  if (butuhKode) {
    if (!kodeNorm) {
      return 'Kode wajib diisi untuk jalur kode atau preset + kode.'
    }
    if (!/^[A-Z0-9_-]{2,32}$/.test(kodeNorm)) {
      return 'Kode: 2–32 karakter huruf besar, angka, - atau _.'
    }
  }

  if (form.kuota.trim() !== '') {
    const kuota = toInt(form.kuota)
    if (kuota === null || kuota <= 0) {
      return 'Kuota harus bilang bulat lebih dari 0, atau kosongkan untuk tanpa batas.'
    }
    if (kuota < terpakaiSaatIni) {
      return `Kuota tidak boleh lebih kecil dari sudah terpakai (${terpakaiSaatIni}).`
    }
  }

  if (
    form.cakupan === 'layanan_tertentu' &&
    layananIds.length === 0
  ) {
    return 'Pilih minimal satu layanan untuk cakupan layanan tertentu.'
  }

  return null
}

export function pesanGalatPromo(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: string }).code === '23505'
  ) {
    return 'Kode promo sudah dipakai. Gunakan kode lain.'
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: string }).code === '23514'
  ) {
    return 'Nilai besaran tidak memenuhi aturan database (cek persen atau nominal).'
  }
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: string }).code === '42501'
  ) {
    return 'Hanya pemilik yang boleh mengelola promo (RLS).'
  }
  if (error instanceof Error) return error.message
  return 'Gagal menyimpan promo.'
}

function kePayloadInsert(form: FormPromo): PromoInsert {
  const besaran = toInt(form.besaran)!
  const butuhKode = form.jalur === 'kode' || form.jalur === 'keduanya'
  const kode = butuhKode ? form.kode.trim().toUpperCase() : null
  const kuota =
    form.kuota.trim() === '' ? null : toInt(form.kuota)

  return {
    nama: form.nama.trim(),
    kode,
    jenis_potongan: form.jenis_potongan,
    besaran,
    cakupan: form.cakupan,
    jalur: form.jalur,
    mulai: form.mulai,
    berakhir: form.berakhir.trim() === '' ? null : form.berakhir,
    kuota,
    outlet_id: form.outletId === '' ? null : form.outletId,
    aktif: form.aktif,
  }
}

export async function muatDataPromo() {
  const [promoRes, linkRes, layananRes, outletRes, diskonRes] = await Promise.all([
    supabase.from('promo').select('*').order('dibuat_pada', { ascending: false }),
    supabase.from('promo_layanan').select('*'),
    supabase.from('layanan').select('id,nama,aktif').order('nama'),
    supabase.from('outlet').select('id,nama').eq('aktif', true).order('nama'),
    supabase.from('transaksi').select('potongan_promo').eq('status', 'selesai'),
  ])
  if (promoRes.error) throw promoRes.error
  if (linkRes.error) throw linkRes.error
  if (layananRes.error) throw layananRes.error
  if (outletRes.error) throw outletRes.error
  if (diskonRes.error) throw diskonRes.error
  const totalDiskonDiberikan = (diskonRes.data ?? []).reduce(
    (sum, row) => sum + (row.potongan_promo ?? 0),
    0,
  )
  return {
    promo: promoRes.data ?? [],
    promo_layanan: linkRes.data ?? [],
    layanan: layananRes.data ?? [],
    outlet: outletRes.data ?? [],
    totalDiskonDiberikan,
  }
}

async function sinkronPromoLayanan(
  promoId: string,
  cakupan: CakupanPromo,
  layananIds: string[],
) {
  const { error: delErr } = await supabase
    .from('promo_layanan')
    .delete()
    .eq('promo_id', promoId)
  if (delErr) throw delErr

  if (cakupan !== 'layanan_tertentu' || layananIds.length === 0) return

  const { error: insErr } = await supabase.from('promo_layanan').insert(
    layananIds.map((layanan_id) => ({ promo_id: promoId, layanan_id })),
  )
  if (insErr) throw insErr
}

export async function simpanPromo(
  form: FormPromo,
  layananIds: string[],
): Promise<Promo> {
  const payload = kePayloadInsert(form)

  if (form.id) {
    const { data, error } = await supabase
      .from('promo')
      .update(payload)
      .eq('id', form.id)
      .select()
      .single()
    if (error) throw error
    await sinkronPromoLayanan(data.id, form.cakupan, layananIds)
    return data
  }

  const { data, error } = await supabase
    .from('promo')
    .insert(payload)
    .select()
    .single()
  if (error) throw error
  await sinkronPromoLayanan(data.id, form.cakupan, layananIds)
  return data
}

export async function ubahStatusPromo(
  id: string,
  aktif: boolean,
): Promise<void> {
  const { error } = await supabase.from('promo').update({ aktif }).eq('id', id)
  if (error) throw error
}