import { useState, type FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { useAsyncData } from '../../../lib/hooks/useAsyncData'
import { pesanError } from '../../../lib/errors'
import { toInt } from '../../../lib/format'
import type { Database } from '../../../types/database'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Modal } from '../../../components/ui/Modal'

type Outlet = Database['public']['Tables']['outlet']['Row']
type OutletInsert = Database['public']['Tables']['outlet']['Insert']

type FormState = {
  id: string | null
  nama: string
  alamat: string
  telepon: string
  jumlah_kursi: string
  aktif: boolean
}

const formKosong: FormState = {
  id: null,
  nama: '',
  alamat: '',
  telepon: '',
  jumlah_kursi: '',
  aktif: true,
}

async function muatOutlet() {
  const { data, error } = await supabase
    .from('outlet')
    .select('*')
    .order('nama', { ascending: true })
  if (error) throw error
  return data ?? []
}

export function OutletPage() {
  const { data, loading, error, reload } = useAsyncData(
    muatOutlet,
    [] as Outlet[],
  )
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<FormState>(formKosong)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function bukaTambah() {
    setForm(formKosong)
    setFormError(null)
    setModalOpen(true)
  }

  function bukaUbah(row: Outlet) {
    setForm({
      id: row.id,
      nama: row.nama,
      alamat: row.alamat ?? '',
      telepon: row.telepon ?? '',
      jumlah_kursi: String(row.jumlah_kursi),
      aktif: row.aktif,
    })
    setFormError(null)
    setModalOpen(true)
  }

  async function simpan(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    const kursi =
      form.jumlah_kursi.trim() === '' ? 0 : toInt(form.jumlah_kursi)
    if (!form.nama.trim()) {
      setFormError('Nama cabang wajib diisi.')
      return
    }
    if (kursi === null || kursi < 0) {
      setFormError('Jumlah kursi harus angka bulat ≥ 0.')
      return
    }

    const payload: OutletInsert = {
      nama: form.nama.trim(),
      alamat: form.alamat.trim() || null,
      telepon: form.telepon.trim() || null,
      jumlah_kursi: kursi,
      aktif: form.aktif,
    }

    setSaving(true)
    const res = form.id
      ? await supabase.from('outlet').update(payload).eq('id', form.id)
      : await supabase.from('outlet').insert(payload)
    setSaving(false)

    if (res.error) {
      setFormError(pesanError(res.error))
      return
    }
    setModalOpen(false)
    await reload()
  }

  return (
    <div className="pos-page w-full">
      <PageHeader
        title="Outlet"
        description="Identitas cabang: nama, alamat, telepon, jumlah kursi, status aktif."
        actions={
          <button
            type="button"
            onClick={bukaTambah}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Tambah outlet
          </button>
        }
      />

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? (
        <p className="text-sm text-neutral-500">Memuat outlet…</p>
      ) : data.length === 0 ? (
        <EmptyState message="Belum ada outlet." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3">Nama cabang</th>
                <th className="px-4 py-3">Alamat</th>
                <th className="px-4 py-3">Telepon</th>
                <th className="px-4 py-3">Kursi</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {data.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-medium text-neutral-900">
                    {row.nama}
                  </td>
                  <td className="px-4 py-3 text-neutral-600">{row.alamat ?? '—'}</td>
                  <td className="px-4 py-3 text-neutral-600">
                    {row.telepon ?? '—'}
                  </td>
                  <td className="px-4 py-3">{row.jumlah_kursi}</td>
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
                      className="text-sm font-medium text-neutral-700 underline-offset-2 hover:underline"
                    >
                      Ubah
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title={form.id ? 'Ubah outlet' : 'Tambah outlet'}
        onClose={() => setModalOpen(false)}
      >
        <form className="space-y-4" onSubmit={simpan}>
          <label className="block text-sm font-medium text-neutral-700">
            Nama cabang
            <input
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
            />
          </label>
          <label className="block text-sm font-medium text-neutral-700">
            Alamat
            <textarea
              rows={2}
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-neutral-700">
              Telepon
              <input
                value={form.telepon}
                onChange={(e) => setForm({ ...form, telepon: e.target.value })}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
              />
            </label>
            <label className="block text-sm font-medium text-neutral-700">
              Jumlah kursi
              <input
                inputMode="numeric"
                placeholder="Contoh: 2"
                value={form.jumlah_kursi}
                onChange={(e) =>
                  setForm({ ...form, jumlah_kursi: e.target.value })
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
    </div>
  )
}
