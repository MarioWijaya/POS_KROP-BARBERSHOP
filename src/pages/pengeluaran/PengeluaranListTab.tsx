import { useCallback, useMemo, useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'
import { pesanError } from '../../lib/errors'
import { formatRupiah, formatTanggal, hariIniWita } from '../../lib/format'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import {
  KATEGORI_PENGELUARAN_SUGGEST,
  muatDaftarPengeluaran,
  pesanGalatKas,
  simpanPengeluaran,
  validasiFilterPengeluaran,
  validasiPengeluaran,
  type FilterPengeluaran,
  type FormPengeluaran,
} from '../../lib/kas-operasional'
import type { Database } from '../../types/database'

type Outlet = Database['public']['Tables']['outlet']['Row']

type Props = {
  isPemilik: boolean
  outletKasir: string | null
  outlet: Outlet[]
}

function awalBulan(): string {
  const today = hariIniWita()
  return `${today.slice(0, 8)}01`
}

function filterAwal(): FilterPengeluaran {
  return {
    tanggalDari: awalBulan(),
    tanggalSampai: hariIniWita(),
    outletId: '',
  }
}

function formKosong(outletId: string): FormPengeluaran {
  return {
    kategori: '',
    nominal: '',
    catatan: '',
    tanggal: hariIniWita(),
    outletId,
  }
}

export function PengeluaranListTab({ isPemilik, outletKasir, outlet }: Props) {
  const [draftFilter, setDraftFilter] = useState(filterAwal)
  const [applied, setApplied] = useState(filterAwal)

  const loader = useCallback(
    () => muatDaftarPengeluaran(applied),
    [applied],
  )
  const { data: daftar, loading, error, reload } = useAsyncData(loader, [])

  const [modalOpen, setModalOpen] = useState(false)
  const defaultOutlet =
    outletKasir ?? (outlet[0]?.id ?? '')
  const [form, setForm] = useState(() => formKosong(defaultOutlet))
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const filterInvalid = useMemo(
    () => Boolean(validasiFilterPengeluaran(draftFilter)),
    [draftFilter],
  )

  const totalPeriode = useMemo(
    () => daftar.reduce((s, row) => s + row.nominal, 0),
    [daftar],
  )

  function terapkanFilter(e: FormEvent) {
    e.preventDefault()
    if (validasiFilterPengeluaran(draftFilter)) return
    setApplied({ ...draftFilter })
  }

  function bukaTambah() {
    setForm(
      formKosong(outletKasir ?? (draftFilter.outletId || defaultOutlet)),
    )
    setFormError(null)
    setModalOpen(true)
  }

  async function simpan(e: FormEvent) {
    e.preventDefault()
    const validasi = validasiPengeluaran(form, isPemilik)
    if (validasi) {
      setFormError(validasi)
      return
    }
    if (!isPemilik && !outletKasir) {
      setFormError('Akun kasir tidak memiliki cabang. Hubungi pemilik.')
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      await simpanPengeluaran(form, outletKasir)
      setModalOpen(false)
      await reload()
    } catch (err) {
      setFormError(pesanGalatKas(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={terapkanFilter}
        className="grid gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Dari</span>
          <input
            type="date"
            value={draftFilter.tanggalDari}
            onChange={(e) =>
              setDraftFilter((f) => ({ ...f, tanggalDari: e.target.value }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-neutral-700">Sampai</span>
          <input
            type="date"
            value={draftFilter.tanggalSampai}
            onChange={(e) =>
              setDraftFilter((f) => ({ ...f, tanggalSampai: e.target.value }))
            }
            className="rounded-lg border border-neutral-300 px-3 py-2"
          />
        </label>
        {isPemilik ? (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-700">Cabang</span>
            <select
              value={draftFilter.outletId}
              onChange={(e) =>
                setDraftFilter((f) => ({ ...f, outletId: e.target.value }))
              }
              className="rounded-lg border border-neutral-300 px-3 py-2"
            >
              <option value="">Semua cabang</option>
              {outlet.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nama}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="flex items-end gap-2">
          <button
            type="submit"
            disabled={filterInvalid}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Terapkan
          </button>
          <button
            type="button"
            onClick={bukaTambah}
            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium"
          >
            + Kas keluar
          </button>
        </div>
      </form>

      {filterInvalid ? (
        <Alert tone="error">
          Tanggal &quot;dari&quot; tidak boleh setelah tanggal &quot;sampai&quot;.
        </Alert>
      ) : null}
      {error ? <Alert tone="error">{pesanError(error)}</Alert> : null}

      {!loading && daftar.length > 0 ? (
        <p className="text-sm text-neutral-600">
          Total filter:{' '}
          <strong className="tabular-nums">{formatRupiah(totalPeriode)}</strong>
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-500">Memuat pengeluaran…</p>
      ) : daftar.length === 0 ? (
        <EmptyState message="Belum ada pengeluaran untuk filter ini." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs text-neutral-500">
                <th className="px-4 py-3 font-medium">Tanggal</th>
                {isPemilik ? (
                  <th className="px-4 py-3 font-medium">Cabang</th>
                ) : null}
                <th className="px-4 py-3 font-medium">Kategori</th>
                <th className="px-4 py-3 text-right font-medium">Nominal</th>
                <th className="px-4 py-3 font-medium">Catatan</th>
                <th className="px-4 py-3 font-medium">Dicatat</th>
              </tr>
            </thead>
            <tbody>
              {daftar.map((row) => (
                <tr key={row.id} className="border-b border-neutral-100">
                  <td className="px-4 py-3">{formatTanggal(row.tanggal)}</td>
                  {isPemilik ? (
                    <td className="px-4 py-3">{row.outlet?.nama ?? '—'}</td>
                  ) : null}
                  <td className="px-4 py-3 font-medium">{row.kategori}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatRupiah(row.nominal)}
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {row.catatan ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-neutral-600">
                    {row.pencatat?.nama ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title="Catat pengeluaran"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm"
              disabled={saving}
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-pengeluaran"
              disabled={saving}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {saving ? 'Menyimpan…' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="form-pengeluaran" onSubmit={simpan} className="space-y-4">
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          {isPemilik ? (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Cabang</span>
              <select
                required
                value={form.outletId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, outletId: e.target.value }))
                }
                className="rounded-lg border border-neutral-300 px-3 py-2"
              >
                <option value="">Pilih cabang</option>
                {outlet.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nama}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Tanggal</span>
            <input
              type="date"
              required
              value={form.tanggal}
              onChange={(e) =>
                setForm((f) => ({ ...f, tanggal: e.target.value }))
              }
              className="rounded-lg border border-neutral-300 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Kategori</span>
            <input
              list="kategori-pengeluaran"
              required
              value={form.kategori}
              onChange={(e) =>
                setForm((f) => ({ ...f, kategori: e.target.value }))
              }
              className="rounded-lg border border-neutral-300 px-3 py-2"
              placeholder="Contoh: Bekal"
            />
            <datalist id="kategori-pengeluaran">
              {KATEGORI_PENGELUARAN_SUGGEST.map((k) => (
                <option key={k} value={k} />
              ))}
            </datalist>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Nominal (Rp)</span>
            <input
              inputMode="numeric"
              required
              value={form.nominal}
              onChange={(e) =>
                setForm((f) => ({ ...f, nominal: e.target.value }))
              }
              className="rounded-lg border border-neutral-300 px-3 py-2 tabular-nums"
              placeholder="50000"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Catatan (opsional)</span>
            <textarea
              rows={2}
              value={form.catatan}
              onChange={(e) =>
                setForm((f) => ({ ...f, catatan: e.target.value }))
              }
              className="rounded-lg border border-neutral-300 px-3 py-2"
            />
          </label>
        </form>
      </Modal>
    </div>
  )
}