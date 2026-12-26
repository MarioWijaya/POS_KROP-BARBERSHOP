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
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Modal } from '../../../components/ui/Modal'

type Layanan = Database['public']['Tables']['layanan']['Row']
type LayananInsert = Database['public']['Tables']['layanan']['Insert']

type FormState = {
  id: string | null
  nama: string
  kategori: string
  harga_dasar: string
  durasi_menit: string
  aktif: boolean
}

const formKosong: FormState = {
  id: null,
  nama: '',
  kategori: '',
  harga_dasar: '',
  durasi_menit: '',
  aktif: true,
}

async function muatData() {
  const [layananRes, aturanRes] = await Promise.all([
    supabase.from('layanan').select('*').order('nama', { ascending: true }),
    supabase.from('aturan_komisi').select('*').eq('jenis', 'layanan'),
  ])
  if (layananRes.error) throw layananRes.error
  if (aturanRes.error) throw aturanRes.error
  return {
    layanan: layananRes.data ?? [],
    aturan: aturanRes.data ?? [],
  }
}

export function LayananPage() {
  const { data, loading, error, reload } = useAsyncData(muatData, {
    layanan: [] as Layanan[],
    aturan: [] as AturanKomisi[],
  })
  const today = useMemo(() => hariIniWita(), [])

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<FormState>(formKosong)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function bukaTambah() {
    setForm(formKosong)
    setFormError(null)
    setModalOpen(true)
  }

  function bukaUbah(row: Layanan) {
    setForm({
      id: row.id,
      nama: row.nama,
      kategori: row.kategori ?? '',
      harga_dasar: String(row.harga_dasar),
      durasi_menit: String(row.durasi_menit),
      aktif: row.aktif,
    })
    setFormError(null)
    setModalOpen(true)
  }

  async function simpan(event: FormEvent) {
    event.preventDefault()
    setFormError(null)

    const harga = toInt(form.harga_dasar)
    const durasi = form.durasi_menit.trim() === '' ? 0 : toInt(form.durasi_menit)

    if (!form.nama.trim()) {
      setFormError('Nama layanan wajib diisi.')
      return
    }
    if (harga === null || harga < 0) {
      setFormError('Harga dasar harus angka bulat rupiah (tanpa desimal).')
      return
    }
    if (durasi === null || durasi < 0) {
      setFormError('Durasi harus angka bulat menit.')
      return
    }

    const payload: LayananInsert = {
      nama: form.nama.trim(),
      kategori: form.kategori.trim() || null,
      harga_dasar: harga,
      durasi_menit: durasi,
      aktif: form.aktif,
    }

    setSaving(true)
    const result = form.id
      ? await supabase.from('layanan').update(payload).eq('id', form.id)
      : await supabase.from('layanan').insert(payload)
    setSaving(false)

    if (result.error) {
      setFormError(pesanError(result.error))
      return
    }
    setModalOpen(false)
    await reload()
  }

  return (
    <div className="pos-page w-full">
      <PageHeader
        title="Layanan"
        description="Nama, kategori, harga dasar, durasi, status aktif, dan tarif komisi layanan."
        actions={
          <button
            type="button"
            onClick={bukaTambah}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Tambah layanan
          </button>
        }
      />

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? (
        <p className="text-sm text-neutral-500">Memuat layanan…</p>
      ) : data.layanan.length === 0 ? (
        <EmptyState message="Belum ada layanan. Tambahkan layanan pertama." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Harga dasar</th>
                <th className="px-4 py-3">Durasi</th>
                <th className="px-4 py-3">Tarif komisi</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {data.layanan.map((row) => {
                const aturan = cariAturanBerlaku(
                  data.aturan,
                  'layanan',
                  row.id,
                  today,
                )
                return (
                  <tr key={row.id}>
                    <td className="px-4 py-3 font-medium text-neutral-900">
                      {row.nama}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {row.kategori ?? '—'}
                    </td>
                    <td className="px-4 py-3">{formatRupiah(row.harga_dasar)}</td>
                    <td className="px-4 py-3">{row.durasi_menit} menit</td>
                    <td className="px-4 py-3 text-neutral-600">
                      {formatAturanKomisi(aturan, 'kepala')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          row.aktif
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-neutral-100 text-neutral-500'
                        }`}
                      >
                        {row.aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => bukaUbah(row)}
                        className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                      >
                        Ubah
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={form.id ? 'Ubah layanan' : 'Tambah layanan'}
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
          <label className="block text-sm font-medium text-neutral-700">
            Kategori (opsional)
            <input
              value={form.kategori}
              onChange={(e) => setForm({ ...form, kategori: e.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-neutral-700">
              Harga dasar (Rp)
              <input
                inputMode="numeric"
                required
                placeholder="Contoh: 50000"
                value={form.harga_dasar}
                onChange={(e) =>
                  setForm({ ...form, harga_dasar: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
              />
            </label>
            <label className="block text-sm font-medium text-neutral-700">
              Durasi (menit)
              <input
                inputMode="numeric"
                placeholder="Contoh: 30"
                value={form.durasi_menit}
                onChange={(e) =>
                  setForm({ ...form, durasi_menit: e.target.value })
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
          <p className="text-xs text-neutral-500">
            Tarif komisi mengikuti aturan default atau override yang diatur di
            Payroll & Komisi → Aturan &amp; Riwayat Komisi.
          </p>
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
    </div>
  )
}
