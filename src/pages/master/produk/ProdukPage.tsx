import { useMemo, useState, type FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { useAsyncData } from '../../../lib/hooks/useAsyncData'
import { pesanError } from '../../../lib/errors'
import { formatRupiah, hariIniWita, toInt } from '../../../lib/format'
import {
  cariAturanBerlaku,
  formatAturanKomisi,
  type AturanKomisi,
} from '../../../lib/komisi'
import type { Database } from '../../../types/database'
import { useAuth } from '../../../auth/useAuth'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Modal } from '../../../components/ui/Modal'

type Produk = Database['public']['Tables']['produk']['Row']
type ProdukInsert = Database['public']['Tables']['produk']['Insert']
type Outlet = Database['public']['Tables']['outlet']['Row']
type StokOutlet = Database['public']['Tables']['stok_outlet']['Row']

type FormState = {
  id: string | null
  nama: string
  harga_jual: string
  harga_modal: string
  batas_stok_minimum: string
  aktif: boolean
}

const formKosong: FormState = {
  id: null,
  nama: '',
  harga_jual: '',
  harga_modal: '',
  batas_stok_minimum: '',
  aktif: true,
}

async function muatData() {
  const [produkRes, stokRes, outletRes, aturanRes] = await Promise.all([
    supabase.from('produk').select('*').order('nama', { ascending: true }),
    supabase.from('stok_outlet').select('*'),
    supabase.from('outlet').select('*').order('nama', { ascending: true }),
    supabase.from('aturan_komisi').select('*').eq('jenis', 'produk'),
  ])
  if (produkRes.error) throw produkRes.error
  if (stokRes.error) throw stokRes.error
  if (outletRes.error) throw outletRes.error
  if (aturanRes.error) throw aturanRes.error
  return {
    produk: produkRes.data ?? [],
    stok: stokRes.data ?? [],
    outlet: outletRes.data ?? [],
    aturan: aturanRes.data ?? [],
  }
}

export function ProdukPage() {
  const { peran, outletId } = useAuth()
  const isPemilik = peran === 'pemilik'
  const { data, loading, error, reload } = useAsyncData(muatData, {
    produk: [] as Produk[],
    stok: [] as StokOutlet[],
    outlet: [] as Outlet[],
    aturan: [] as AturanKomisi[],
  })
  const today = useMemo(() => hariIniWita(), [])
  const outletTerlihat = isPemilik
    ? data.outlet
    : data.outlet.filter((o) => o.id === outletId)

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<FormState>(formKosong)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [stokTarget, setStokTarget] = useState<{
    produk: Produk
    outlet: Outlet
  } | null>(null)
  const [stokJumlah, setStokJumlah] = useState('')
  const [stokCatatan, setStokCatatan] = useState('')
  const [stokError, setStokError] = useState<string | null>(null)
  const [stokSaving, setStokSaving] = useState(false)

  function bukaTambah() {
    setForm(formKosong)
    setFormError(null)
    setModalOpen(true)
  }

  function bukaUbah(row: Produk) {
    setForm({
      id: row.id,
      nama: row.nama,
      harga_jual: String(row.harga_jual),
      harga_modal: String(row.harga_modal),
      batas_stok_minimum: String(row.batas_stok_minimum),
      aktif: row.aktif,
    })
    setFormError(null)
    setModalOpen(true)
  }

  async function simpan(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    const hargaJual = toInt(form.harga_jual)
    const hargaModal =
      form.harga_modal.trim() === '' ? 0 : toInt(form.harga_modal)
    const batas =
      form.batas_stok_minimum.trim() === '' ? 0 : toInt(form.batas_stok_minimum)

    if (!form.nama.trim()) {
      setFormError('Nama produk wajib diisi.')
      return
    }
    if (hargaJual === null || hargaJual < 0) {
      setFormError('Harga jual harus angka bulat rupiah.')
      return
    }
    if (hargaModal === null || hargaModal < 0) {
      setFormError('Harga modal harus angka bulat rupiah.')
      return
    }
    if (batas === null || batas < 0) {
      setFormError('Batas stok minimum harus angka bulat.')
      return
    }

    const payload: ProdukInsert = {
      nama: form.nama.trim(),
      harga_jual: hargaJual,
      harga_modal: hargaModal,
      batas_stok_minimum: batas,
      aktif: form.aktif,
    }

    setSaving(true)
    const result = form.id
      ? await supabase.from('produk').update(payload).eq('id', form.id)
      : await supabase.from('produk').insert(payload)
    setSaving(false)

    if (result.error) {
      setFormError(pesanError(result.error))
      return
    }
    setModalOpen(false)
    await reload()
  }

  function bukaStok(row: Produk, outlet: Outlet) {
    const current = data.stok.find(
      (s) => s.produk_id === row.id && s.outlet_id === outlet.id,
    )
    setStokTarget({ produk: row, outlet })
    setStokJumlah(current ? String(current.jumlah) : '')
    setStokCatatan('')
    setStokError(null)
  }

  async function bacaStok(
    produkId: string,
    outletId: string,
  ): Promise<number | null> {
    const { data, error } = await supabase
      .from('stok_outlet')
      .select('jumlah')
      .eq('produk_id', produkId)
      .eq('outlet_id', outletId)
      .maybeSingle()
    if (error) throw error
    return data ? (data.jumlah as number) : null
  }

  async function simpanStok(event: FormEvent) {
    event.preventDefault()
    if (!stokTarget) return
    setStokError(null)

    const jumlahBaru = toInt(stokJumlah)
    if (jumlahBaru === null || jumlahBaru < 0) {
      setStokError('Jumlah stok harus angka bulat ≥ 0.')
      return
    }
    const { produk, outlet } = stokTarget

    setStokSaving(true)
    try {
      const jumlahLama = (await bacaStok(produk.id, outlet.id)) ?? 0
      const perubahan = jumlahBaru - jumlahLama
      if (perubahan === 0) {
        setStokSaving(false)
        setStokError('Jumlah tidak berubah.')
        return
      }

      // Insert gerakan dulu. Jika database memakai trigger yang menambah
      // `perubahan` ke stok_outlet, jangan update stok_outlet langsung —
      // nanti selisihnya diterapkan dua kali.
      const gerak = await supabase.from('gerakan_stok').insert({
        produk_id: produk.id,
        outlet_id: outlet.id,
        perubahan,
        stok_setelah: jumlahBaru,
        alasan: 'penyesuaian',
        catatan: stokCatatan.trim() || null,
      })
      if (gerak.error) throw gerak.error

      const setelahTrigger = (await bacaStok(produk.id, outlet.id)) ?? 0
      if (setelahTrigger !== jumlahBaru) {
        // Tidak ada trigger yang mengubah stok: set langsung ke nilai target.
        const res = await supabase.from('stok_outlet').upsert(
          {
            produk_id: produk.id,
            outlet_id: outlet.id,
            jumlah: jumlahBaru,
          },
          { onConflict: 'produk_id,outlet_id' },
        )
        if (res.error) throw res.error
      }
    } catch (err) {
      setStokSaving(false)
      setStokError(pesanError(err))
      return
    }
    setStokSaving(false)
    setStokTarget(null)
    await reload()
  }

  return (
    <div className="pos-page w-full">
      <PageHeader
        description="Harga jual, harga modal, batas stok minimum, tarif komisi, dan stok per cabang."
        actions={
          isPemilik ? (
            <button
              type="button"
              onClick={bukaTambah}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800"
            >
              Tambah produk
            </button>
          ) : null
        }
      />

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? (
        <p className="text-sm text-neutral-500">Memuat produk…</p>
      ) : data.produk.length === 0 ? (
        <EmptyState message="Belum ada produk." />
      ) : (
        <div className="space-y-4">
          {data.produk.map((row) => {
            const aturan = cariAturanBerlaku(data.aturan, 'produk', row.id, today)
            return (
              <div
                key={row.id}
                className="rounded-xl border border-neutral-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-medium text-neutral-900">{row.nama}</h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          row.aktif
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-neutral-100 text-neutral-500'
                        }`}
                      >
                        {row.aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-neutral-600">
                      Jual {formatRupiah(row.harga_jual)} · Modal{' '}
                      {formatRupiah(row.harga_modal)} · Min. stok{' '}
                      {row.batas_stok_minimum} · Komisi{' '}
                      {formatAturanKomisi(aturan, 'unit')}
                    </p>
                  </div>
                  {isPemilik ? (
                    <button
                      type="button"
                      onClick={() => bukaUbah(row)}
                      className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                    >
                      Ubah
                    </button>
                  ) : null}
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {outletTerlihat.map((outlet) => {
                    const stok = data.stok.find(
                      (s) => s.produk_id === row.id && s.outlet_id === outlet.id,
                    )
                    const jumlah = stok?.jumlah ?? 0
                    const kurang = jumlah <= row.batas_stok_minimum
                    return (
                      <div
                        key={outlet.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                      >
                        <div>
                          <p className="text-neutral-500">{outlet.nama}</p>
                          <p
                            className={`font-semibold ${
                              kurang ? 'text-amber-700' : 'text-neutral-900'
                            }`}
                          >
                            {jumlah} unit
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => bukaStok(row, outlet)}
                          className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium hover:bg-neutral-50"
                        >
                          Sesuaikan
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={form.id ? 'Ubah produk' : 'Tambah produk'}
        onClose={() => setModalOpen(false)}
      >
        <form className="space-y-4" onSubmit={simpan}>
          <label className="block text-sm font-medium text-neutral-700">
            Nama
            <input
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-neutral-700">
              Harga jual (Rp)
              <input
                inputMode="numeric"
                required
                placeholder="Contoh: 50000"
                value={form.harga_jual}
                onChange={(e) => setForm({ ...form, harga_jual: e.target.value })}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
              />
            </label>
            <label className="block text-sm font-medium text-neutral-700">
              Harga modal (Rp)
              <input
                inputMode="numeric"
                placeholder="Contoh: 45000"
                value={form.harga_modal}
                onChange={(e) => setForm({ ...form, harga_modal: e.target.value })}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
              />
            </label>
            <label className="block text-sm font-medium text-neutral-700">
              Batas stok minimum
              <input
                inputMode="numeric"
                placeholder="Contoh: 5"
                value={form.batas_stok_minimum}
                onChange={(e) =>
                  setForm({ ...form, batas_stok_minimum: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input
              type="checkbox"
              checked={form.aktif}
              onChange={(e) => setForm({ ...form, aktif: e.target.checked })}
            />
            Aktif
          </label>
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? 'Menyimpan…' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={stokTarget !== null}
        title={
          stokTarget
            ? `Sesuaikan stok — ${stokTarget.produk.nama} (${stokTarget.outlet.nama})`
            : 'Sesuaikan stok'
        }
        onClose={() => setStokTarget(null)}
      >
        <form className="space-y-4" onSubmit={simpanStok}>
          <label className="block text-sm font-medium text-neutral-700">
            Jumlah stok baru (unit)
            <input
              inputMode="numeric"
              required
              value={stokJumlah}
              onChange={(e) => setStokJumlah(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
            />
          </label>
          <label className="block text-sm font-medium text-neutral-700">
            Alasan penyesuaian (opsional)
            <textarea
              rows={3}
              placeholder="Contoh: stok opname, barang rusak, koreksi input"
              value={stokCatatan}
              onChange={(e) => setStokCatatan(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
            />
          </label>
          {stokError ? <Alert tone="error">{stokError}</Alert> : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStokTarget(null)}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={stokSaving}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {stokSaving ? 'Menyimpan…' : 'Simpan penyesuaian'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
