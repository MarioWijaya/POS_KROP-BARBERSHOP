import { useState, type FormEvent } from 'react'
import { supabase } from '../../../lib/supabase'
import { useAsyncData } from '../../../lib/hooks/useAsyncData'
import { pesanError } from '../../../lib/errors'
import { formatRupiahF2, hariIniWita, toInt } from '../../../lib/format'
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

type DataOutlet = {
  outlet: Outlet[]
  barber: { id: string; outlet_id: string; aktif: boolean }[]
  hariIni: { outlet_id: string; total: number }[]
}

async function muatOutlet(): Promise<DataOutlet> {
  const today = hariIniWita()
  const [outletRes, barberRes, txRes] = await Promise.all([
    supabase.from('outlet').select('*').order('nama', { ascending: true }),
    supabase.from('barber').select('id, outlet_id, aktif'),
    supabase
      .from('transaksi')
      .select('outlet_id, total')
      .eq('status', 'selesai')
      .eq('tanggal', today),
  ])
  if (outletRes.error) throw outletRes.error
  if (barberRes.error) throw barberRes.error
  if (txRes.error) throw txRes.error
  return {
    outlet: outletRes.data ?? [],
    barber: barberRes.data ?? [],
    hariIni: txRes.data ?? [],
  }
}

export function OutletPage() {
  const { data: bundle, loading, error, reload } = useAsyncData(
    muatOutlet,
    { outlet: [] as Outlet[], barber: [], hariIni: [] } as DataOutlet,
  )
  const data = bundle.outlet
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
      ) : (() => {
        const totalOutlet = data.length
        const totalAktif = data.filter((o) => o.aktif).length
        const totalKursi = data.reduce((s, o) => s + o.jumlah_kursi, 0)
        const totalKaryawan = bundle.barber.length
        const karyawanAktif = bundle.barber.filter((b) => b.aktif).length
        const totalTransaksi = bundle.hariIni.length
        const pendapatanHariIni = bundle.hariIni.reduce(
          (s, t) => s + t.total,
          0,
        )
        return (
          <>
            <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiBox
                label="Total outlet"
                value={String(totalOutlet)}
                footnote={`${totalAktif} aktif`}
              />
              <KpiBox
                label="Total kursi"
                value={String(totalKursi)}
                footnote="Tersebar di semua outlet"
              />
              <KpiBox
                label="Karyawan"
                value={String(totalKaryawan)}
                footnote={`${karyawanAktif} aktif sekarang`}
              />
              <KpiBox
                label="Pendapatan hari ini"
                value={formatRupiahF2(pendapatanHariIni)}
                footnote={`Semua outlet · ${totalTransaksi} transaksi`}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {data.map((row) => {
                const kursi = row.jumlah_kursi
                const karyawanOutlet = bundle.barber.filter(
                  (b) => b.outlet_id === row.id,
                ).length
                const trxOutlet = bundle.hariIni.filter(
                  (t) => t.outlet_id === row.id,
                )
                const pendapatanOutlet = trxOutlet.reduce(
                  (s, t) => s + t.total,
                  0,
                )
                return (
                  <article
                    key={row.id}
                    className="flex flex-col rounded-2xl border-2 border-neutral-900 bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                              row.aktif ? 'bg-emerald-500' : 'bg-neutral-300'
                            }`}
                            aria-hidden
                          />
                          <h2 className="truncate text-lg font-semibold text-neutral-900">
                            {row.nama}
                          </h2>
                        </div>
                        <p className="mt-1 text-xs text-neutral-500">
                          {row.alamat?.trim() || 'Alamat belum diisi'}
                          {row.telepon?.trim() ? ` · ${row.telepon.trim()}` : ''}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                          row.aktif
                            ? 'bg-neutral-900 text-white'
                            : 'bg-neutral-100 text-neutral-500'
                        }`}
                      >
                        {row.aktif ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-4 border-t border-neutral-200 pt-4">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                          Kursi
                        </p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums text-neutral-900">
                          {kursi}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                          Karyawan
                        </p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums text-neutral-900">
                          {karyawanOutlet}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                          Trx hari ini
                        </p>
                        <p className="mt-1 text-2xl font-semibold tabular-nums text-neutral-900">
                          {trxOutlet.length}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-end justify-between gap-3 border-t border-neutral-200 pt-4">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                          Pendapatan hari ini
                        </p>
                        <p className="mt-1 text-lg font-semibold tabular-nums text-neutral-900">
                          {formatRupiahF2(pendapatanOutlet)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => bukaUbah(row)}
                        className="shrink-0 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                      >
                        Edit
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          </>
        )
      })()}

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


function KpiBox({
  label,
  value,
  footnote,
}: {
  label: string
  value: string
  footnote: string
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-neutral-900">
        {value}
      </p>
      <p className="mt-1 text-[11px] text-neutral-500">{footnote}</p>
    </div>
  )
}
