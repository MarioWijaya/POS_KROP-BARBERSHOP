import { useMemo, useState, type FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { useAsyncData } from '../../../lib/hooks/useAsyncData'
import { pesanError } from '../../../lib/errors'
import { formatRupiah, formatTanggal, hariIniWita, toInt } from '../../../lib/format'
import type { Database } from '../../../types/database'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Modal } from '../../../components/ui/Modal'

type Barber = Database['public']['Tables']['barber']['Row']
type BarberInsert = Database['public']['Tables']['barber']['Insert']
type Outlet = Database['public']['Tables']['outlet']['Row']
type RiwayatGaji = Database['public']['Tables']['riwayat_gaji']['Row']

type FormState = {
  id: string | null
  nama: string
  kontak: string
  outlet_id: string
  tanggal_mulai: string
  aktif: boolean
  gaji_pokok: string
}

async function muatData() {
  const [barberRes, outletRes, gajiRes] = await Promise.all([
    supabase.from('barber').select('*').order('nama', { ascending: true }),
    supabase.from('outlet').select('*').order('nama', { ascending: true }),
    supabase.from('riwayat_gaji').select('*').order('berlaku_mulai', {
      ascending: false,
    }),
  ])
  if (barberRes.error) throw barberRes.error
  if (outletRes.error) throw outletRes.error
  if (gajiRes.error) throw gajiRes.error
  return {
    barber: barberRes.data ?? [],
    outlet: outletRes.data ?? [],
    gaji: gajiRes.data ?? [],
  }
}

function gajiBerlaku(rows: RiwayatGaji[], barberId: string, tanggal: string) {
  return (
    rows
      .filter((g) => g.barber_id === barberId && g.berlaku_mulai <= tanggal)
      .reduce<RiwayatGaji | null>(
        (best, row) => (!best || row.berlaku_mulai > best.berlaku_mulai ? row : best),
        null,
      ) ?? null
  )
}

export function KaryawanPage() {
  const today = useMemo(() => hariIniWita(), [])
  const { data, loading, error, reload } = useAsyncData(muatData, {
    barber: [] as Barber[],
    outlet: [] as Outlet[],
    gaji: [] as RiwayatGaji[],
  })

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<FormState>({
    id: null,
    nama: '',
    kontak: '',
    outlet_id: '',
    tanggal_mulai: today,
    aktif: true,
    gaji_pokok: '',
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [gajiTarget, setGajiTarget] = useState<Barber | null>(null)
  const [gajiNominal, setGajiNominal] = useState('')
  const [gajiMulai, setGajiMulai] = useState(today)
  const [gajiError, setGajiError] = useState<string | null>(null)
  const [gajiSaving, setGajiSaving] = useState(false)

  const [detailTarget, setDetailTarget] = useState<Barber | null>(null)

  function bukaTambah() {
    setForm({
      id: null,
      nama: '',
      kontak: '',
      outlet_id: data.outlet[0]?.id ?? '',
      tanggal_mulai: today,
      aktif: true,
      gaji_pokok: '',
    })
    setFormError(null)
    setModalOpen(true)
  }

  function bukaUbah(row: Barber) {
    setForm({
      id: row.id,
      nama: row.nama,
      kontak: row.kontak ?? '',
      outlet_id: row.outlet_id,
      tanggal_mulai: row.tanggal_mulai,
      aktif: row.aktif,
      gaji_pokok: '',
    })
    setFormError(null)
    setModalOpen(true)
  }

  async function simpan(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    if (!form.nama.trim()) {
      setFormError('Nama barber wajib diisi.')
      return
    }
    if (!form.outlet_id) {
      setFormError('Outlet penugasan wajib dipilih.')
      return
    }
    if (!form.tanggal_mulai) {
      setFormError('Tanggal mulai wajib diisi.')
      return
    }

    let gajiAwal: number | null = null
    if (!form.id) {
      gajiAwal = toInt(form.gaji_pokok)
      if (gajiAwal === null || gajiAwal < 0) {
        setFormError('Gaji pokok awal harus angka bulat rupiah.')
        return
      }
    }

    const payload: BarberInsert = {
      nama: form.nama.trim(),
      kontak: form.kontak.trim() || null,
      outlet_id: form.outlet_id,
      tanggal_mulai: form.tanggal_mulai,
      aktif: form.aktif,
    }

    setSaving(true)
    if (form.id) {
      const res = await supabase.from('barber').update(payload).eq('id', form.id)
      setSaving(false)
      if (res.error) {
        setFormError(pesanError(res.error))
        return
      }
    } else {
      const res = await supabase.from('barber').insert(payload).select('id').single()
      if (res.error) {
        setSaving(false)
        setFormError(pesanError(res.error))
        return
      }
      if (gajiAwal !== null && res.data) {
        const gajiRes = await supabase.from('riwayat_gaji').insert({
          barber_id: res.data.id,
          gaji_pokok: gajiAwal,
          berlaku_mulai: form.tanggal_mulai,
        })
        setSaving(false)
        if (gajiRes.error) {
          setFormError(
            `Barber tersimpan, tetapi gaji pokok gagal disimpan: ${pesanError(gajiRes.error)}`,
          )
          await reload()
          return
        }
      } else {
        setSaving(false)
      }
    }
    setModalOpen(false)
    await reload()
  }

  function bukaGaji(row: Barber) {
    const active = gajiBerlaku(data.gaji, row.id, today)
    setGajiTarget(row)
    setGajiNominal(active ? String(active.gaji_pokok) : '')
    setGajiMulai(today)
    setGajiError(null)
  }

  async function simpanGaji(event: FormEvent) {
    event.preventDefault()
    if (!gajiTarget) return
    setGajiError(null)
    const nominal = toInt(gajiNominal)
    if (nominal === null || nominal < 0) {
      setGajiError('Gaji pokok harus angka bulat rupiah.')
      return
    }
    if (!gajiMulai) {
      setGajiError('Tanggal berlaku mulai wajib diisi.')
      return
    }
    setGajiSaving(true)
    const res = await supabase.from('riwayat_gaji').insert({
      barber_id: gajiTarget.id,
      gaji_pokok: nominal,
      berlaku_mulai: gajiMulai,
    })
    setGajiSaving(false)
    if (res.error) {
      setGajiError(pesanError(res.error))
      return
    }
    setGajiTarget(null)
    await reload()
  }

  return (
    <div className="pos-page w-full">
      <PageHeader
        title="Karyawan"
        description="Data barber: kontak, gaji pokok beserta riwayatnya, tanggal mulai, outlet, status aktif."
        actions={
          <button
            type="button"
            onClick={bukaTambah}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Tambah karyawan
          </button>
        }
      />

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? (
        <p className="text-sm text-neutral-500">Memuat karyawan…</p>
      ) : data.barber.length === 0 ? (
        <EmptyState message="Belum ada barber. Tambahkan karyawan pertama." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Kontak</th>
                <th className="px-4 py-3">Outlet</th>
                <th className="px-4 py-3">Mulai</th>
                <th className="px-4 py-3">Gaji pokok aktif</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {data.barber.map((row) => {
                const gaji = gajiBerlaku(data.gaji, row.id, today)
                const outlet = data.outlet.find((o) => o.id === row.outlet_id)
                return (
                  <tr key={row.id}>
                    <td className="px-4 py-3 font-medium text-neutral-900">
                      {row.nama}
                    </td>
                    <td className="px-4 py-3 text-neutral-600">
                      {row.kontak ?? '—'}
                    </td>
                    <td className="px-4 py-3">{outlet?.nama ?? '—'}</td>
                    <td className="px-4 py-3">{formatTanggal(row.tanggal_mulai)}</td>
                    <td className="px-4 py-3">
                      {gaji ? formatRupiah(gaji.gaji_pokok) : 'Belum diatur'}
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
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => bukaGaji(row)}
                          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                        >
                          Gaji
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailTarget(row)}
                          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                        >
                          Riwayat
                        </button>
                        <button
                          type="button"
                          onClick={() => bukaUbah(row)}
                          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                        >
                          Ubah
                        </button>
                      </div>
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
        title={form.id ? 'Ubah karyawan' : 'Tambah karyawan'}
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
            Kontak (opsional)
            <input
              value={form.kontak}
              onChange={(e) => setForm({ ...form, kontak: e.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-neutral-700">
              Outlet penugasan
              <select
                required
                value={form.outlet_id}
                onChange={(e) => setForm({ ...form, outlet_id: e.target.value })}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
              >
                <option value="">Pilih outlet…</option>
                {data.outlet.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nama}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-neutral-700">
              Tanggal mulai
              <input
                type="date"
                required
                value={form.tanggal_mulai}
                onChange={(e) =>
                  setForm({ ...form, tanggal_mulai: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
              />
            </label>
          </div>
          {form.id ? null : (
            <label className="block text-sm font-medium text-neutral-700">
              Gaji pokok awal (Rp)
              <input
                inputMode="numeric"
                required
                placeholder="Contoh: 1500000"
                value={form.gaji_pokok}
                onChange={(e) => setForm({ ...form, gaji_pokok: e.target.value })}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
              />
            </label>
          )}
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
        open={gajiTarget !== null}
        title={gajiTarget ? `Gaji pokok — ${gajiTarget.nama}` : 'Gaji pokok'}
        onClose={() => setGajiTarget(null)}
      >
        <form className="space-y-4" onSubmit={simpanGaji}>
          <p className="text-xs text-neutral-500">
            Gaji pokok disimpan sebagai riwayat berversi. Perubahan berlaku untuk
            periode berikutnya dan tidak mengubah periode lampau.
          </p>
          <label className="block text-sm font-medium text-neutral-700">
            Gaji pokok baru (Rp)
            <input
              inputMode="numeric"
              required
              placeholder="Contoh: 1500000"
              value={gajiNominal}
              onChange={(e) => setGajiNominal(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
            />
          </label>
          <label className="block text-sm font-medium text-neutral-700">
            Berlaku mulai
            <input
              type="date"
              required
              value={gajiMulai}
              onChange={(e) => setGajiMulai(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
            />
          </label>
          {gajiError ? <Alert tone="error">{gajiError}</Alert> : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setGajiTarget(null)}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={gajiSaving}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {gajiSaving ? 'Menyimpan…' : 'Simpan gaji'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={detailTarget !== null}
        title={
          detailTarget ? `Riwayat gaji — ${detailTarget.nama}` : 'Riwayat gaji'
        }
        onClose={() => setDetailTarget(null)}
      >
        {detailTarget && (() => {
          const rows = data.gaji.filter((g) => g.barber_id === detailTarget.id)
          if (rows.length === 0) {
            return <EmptyState message="Belum ada riwayat gaji." />
          }
          return (
            <ul className="divide-y divide-neutral-100">
              {rows.map((g) => (
                <li key={g.id} className="flex justify-between py-3 text-sm">
                  <span className="text-neutral-600">
                    Berlaku {formatTanggal(g.berlaku_mulai)}
                  </span>
                  <span className="font-medium text-neutral-900">
                    {formatRupiah(g.gaji_pokok)}
                  </span>
                </li>
              ))}
            </ul>
          )
        })()}
      </Modal>
    </div>
  )
}
