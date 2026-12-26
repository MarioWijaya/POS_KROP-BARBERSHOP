import { useMemo, useState, type FormEvent } from 'react'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import { pesanError } from '../../lib/errors'
import { formatTanggal, hariIniWita } from '../../lib/format'
import {
  LABEL_CAKUPAN,
  LABEL_JALUR,
  formatBesaranPromo,
  muatDataPromo,
  pesanGalatPromo,
  simpanPromo,
  statusTampilanPromo,
  ubahStatusPromo,
  validasiFormPromo,
  type FormPromo,
} from '../../lib/promo-admin'
import type { Database } from '../../types/database'
import { PageHeader } from '../../components/ui/PageHeader'
import { Alert } from '../../components/ui/Alert'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'

type Promo = Database['public']['Tables']['promo']['Row']

const formKosong = (): FormPromo => ({
  id: null,
  nama: '',
  kode: '',
  jenis_potongan: 'nominal',
  besaran: '',
  cakupan: 'semua_layanan',
  jalur: 'preset',
  mulai: hariIniWita(),
  berakhir: '',
  kuota: '',
  outletId: '',
  aktif: true,
})

function tanggalUntukInput(value: string | null): string {
  if (!value) return ''
  return value.slice(0, 10)
}

export function PromoPage() {
  const { data, loading, error, reload } = useAsyncData(muatDataPromo, {
    promo: [] as Promo[],
    promo_layanan: [] as Database['public']['Tables']['promo_layanan']['Row'][],
    layanan: [] as { id: string; nama: string; aktif: boolean }[],
    outlet: [] as { id: string; nama: string }[],
  })

  const linkByPromo = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const row of data.promo_layanan) {
      const arr = map.get(row.promo_id) ?? []
      arr.push(row.layanan_id)
      map.set(row.promo_id, arr)
    }
    return map
  }, [data.promo_layanan])

  const namaLayanan = useMemo(() => {
    return new Map(data.layanan.map((l) => [l.id, l.nama]))
  }, [data.layanan])

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<FormPromo>(formKosong)
  const [layananIds, setLayananIds] = useState<string[]>([])
  const [terpakaiEdit, setTerpakaiEdit] = useState(0)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function bukaTambah() {
    setForm(formKosong())
    setLayananIds([])
    setTerpakaiEdit(0)
    setFormError(null)
    setModalOpen(true)
  }

  function bukaUbah(row: Promo) {
    setForm({
      id: row.id,
      nama: row.nama,
      kode: row.kode ?? '',
      jenis_potongan: row.jenis_potongan,
      besaran: String(row.besaran),
      cakupan: row.cakupan,
      jalur: row.jalur,
      mulai: tanggalUntukInput(row.mulai),
      berakhir: tanggalUntukInput(row.berakhir),
      kuota: row.kuota === null ? '' : String(row.kuota),
      outletId: row.outlet_id ?? '',
      aktif: row.aktif,
    })
    setLayananIds(linkByPromo.get(row.id) ?? [])
    setTerpakaiEdit(row.terpakai)
    setFormError(null)
    setModalOpen(true)
  }

  function toggleLayanan(id: string) {
    setLayananIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  async function onSimpan(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    const galat = validasiFormPromo(form, layananIds, terpakaiEdit)
    if (galat) {
      setFormError(galat)
      return
    }
    setSaving(true)
    try {
      await simpanPromo(form, layananIds)
      setModalOpen(false)
      await reload()
    } catch (err) {
      setFormError(pesanGalatPromo(err))
    } finally {
      setSaving(false)
    }
  }

  async function onToggleAktif(row: Promo) {
    try {
      await ubahStatusPromo(row.id, !row.aktif)
      await reload()
    } catch (err) {
      setFormError(pesanGalatPromo(err))
    }
  }

  const butuhKode = form.jalur === 'kode' || form.jalur === 'keduanya'
  const tampilLayanan = form.cakupan === 'layanan_tertentu'

  return (
    <div className="pos-page w-full">
      <PageHeader
        title="Promo"
        description="Preset dan kode untuk kasir. Kuota dan pemakaian dikunci di database saat transaksi."
        actions={
          <button
            type="button"
            onClick={bukaTambah}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
          >
            Tambah promo
          </button>
        }
      />

      {error ? (
        <Alert tone="error" >
          {pesanError(error)}
        </Alert>
      ) : null}

      {loading ? (
        <p className="text-sm text-neutral-600">Memuat promo…</p>
      ) : data.promo.length === 0 ? (
        <EmptyState message="Belum ada promo. Buat promo Grand Opening atau preset harian dari tombol di atas." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-600">
              <tr>
                <th className="px-4 py-3 font-medium">Nama / kode</th>
                <th className="px-4 py-3 font-medium">Potongan</th>
                <th className="px-4 py-3 font-medium">Cakupan & jalur</th>
                <th className="px-4 py-3 font-medium">Masa berlaku</th>
                <th className="px-4 py-3 font-medium">Pemakaian</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {data.promo.map((row) => {
                const st = statusTampilanPromo(row)
                const outletNama = row.outlet_id
                  ? data.outlet.find((o) => o.id === row.outlet_id)?.nama
                  : 'Semua cabang'
                const layananTerpilih = (linkByPromo.get(row.id) ?? [])
                  .map((id) => namaLayanan.get(id))
                  .filter(Boolean)

                return (
                  <tr
                    key={row.id}
                    className="border-b border-neutral-100 last:border-0"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-neutral-900">
                        {row.nama}
                      </div>
                      {row.kode ? (
                        <div className="font-mono text-xs text-neutral-500">
                          {row.kode}
                        </div>
                      ) : null}
                      <div className="text-xs text-neutral-500">{outletNama}</div>
                    </td>
                    <td className="px-4 py-3">
                      {formatBesaranPromo(row.jenis_potongan, row.besaran)}
                    </td>
                    <td className="px-4 py-3">
                      <div>{LABEL_CAKUPAN[row.cakupan]}</div>
                      <div className="text-xs text-neutral-500">
                        {LABEL_JALUR[row.jalur]}
                      </div>
                      {row.cakupan === 'layanan_tertentu' &&
                      layananTerpilih.length > 0 ? (
                        <div className="mt-1 text-xs text-neutral-500">
                          {layananTerpilih.join(', ')}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {formatTanggal(row.mulai)}
                      {row.berakhir ? (
                        <>
                          {' '}
                          – {formatTanggal(row.berakhir)}
                        </>
                      ) : (
                        <span className="text-neutral-400"> – ∞</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.terpakai}
                      {row.kuota !== null ? ` / ${row.kuota}` : ' / ∞'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${st.kelas}`}
                      >
                        {st.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => bukaUbah(row)}
                          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => void onToggleAktif(row)}
                          className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                        >
                          {row.aktif ? 'Nonaktifkan' : 'Aktifkan'}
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
        title={form.id ? 'Ubah promo' : 'Tambah promo'}
        onClose={() => setModalOpen(false)}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              form="form-promo"
              disabled={saving}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {saving ? 'Menyimpan…' : 'Simpan'}
            </button>
          </>
        }
      >
        <form id="form-promo" onSubmit={(e) => void onSimpan(e)} className="space-y-4">
          {formError ? <Alert tone="error">{formError}</Alert> : null}
          {terpakaiEdit > 0 ? (
            <Alert tone="info">
              Sudah dipakai {terpakaiEdit} kali. Besaran/kuota bisa diubah, tetapi
              pemakaian tidak bisa dikurangi dari sini.
            </Alert>
          ) : null}

          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-neutral-700">Nama promo</span>
            <input
              value={form.nama}
              onChange={(e) => setForm((f) => ({ ...f, nama: e.target.value }))}
              className="rounded-lg border border-neutral-300 px-3 py-2"
              required
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-neutral-700">Jenis potongan</span>
              <select
                value={form.jenis_potongan}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    jenis_potongan: e.target.value as FormPromo['jenis_potongan'],
                  }))
                }
                className="rounded-lg border border-neutral-300 px-3 py-2"
              >
                <option value="nominal">Nominal (Rp)</option>
                <option value="persen">Persen (%)</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-neutral-700">Besaran</span>
              <input
                inputMode="numeric"
                value={form.besaran}
                onChange={(e) =>
                  setForm((f) => ({ ...f, besaran: e.target.value }))
                }
                className="rounded-lg border border-neutral-300 px-3 py-2"
                placeholder={form.jenis_potongan === 'persen' ? '1–100' : 'Rp bulat'}
                required
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-neutral-700">Cakupan</span>
              <select
                value={form.cakupan}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    cakupan: e.target.value as FormPromo['cakupan'],
                  }))
                }
                className="rounded-lg border border-neutral-300 px-3 py-2"
              >
                {(
                  Object.entries(LABEL_CAKUPAN) as [FormPromo['cakupan'], string][]
                ).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-neutral-700">Jalur di kasir</span>
              <select
                value={form.jalur}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    jalur: e.target.value as FormPromo['jalur'],
                  }))
                }
                className="rounded-lg border border-neutral-300 px-3 py-2"
              >
                {(
                  Object.entries(LABEL_JALUR) as [FormPromo['jalur'], string][]
                ).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {butuhKode ? (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-neutral-700">Kode promo</span>
              <input
                value={form.kode}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    kode: e.target.value.toUpperCase(),
                  }))
                }
                className="rounded-lg border border-neutral-300 px-3 py-2 font-mono uppercase"
                placeholder="GO50"
              />
            </label>
          ) : (
            <p className="text-xs text-neutral-500">
              Jalur preset saja — kode tidak dipakai di kasir (kartu preset).
            </p>
          )}

          {tampilLayanan ? (
            <fieldset className="rounded-lg border border-neutral-200 p-3 text-sm">
              <legend className="px-1 font-medium text-neutral-700">
                Layanan yang termasuk
              </legend>
              <div className="mt-2 max-h-40 space-y-2 overflow-y-auto">
                {data.layanan.filter((l) => l.aktif).length === 0 ? (
                  <p className="text-neutral-500">Belum ada layanan aktif.</p>
                ) : (
                  data.layanan
                    .filter((l) => l.aktif)
                    .map((l) => (
                      <label key={l.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={layananIds.includes(l.id)}
                          onChange={() => toggleLayanan(l.id)}
                        />
                        {l.nama}
                      </label>
                    ))
                )}
              </div>
            </fieldset>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-neutral-700">Mulai</span>
              <input
                type="date"
                value={form.mulai}
                onChange={(e) =>
                  setForm((f) => ({ ...f, mulai: e.target.value }))
                }
                className="rounded-lg border border-neutral-300 px-3 py-2"
                required
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-neutral-700">Berakhir (opsional)</span>
              <input
                type="date"
                value={form.berakhir}
                onChange={(e) =>
                  setForm((f) => ({ ...f, berakhir: e.target.value }))
                }
                className="rounded-lg border border-neutral-300 px-3 py-2"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-neutral-700">Kuota (opsional)</span>
              <input
                inputMode="numeric"
                value={form.kuota}
                onChange={(e) =>
                  setForm((f) => ({ ...f, kuota: e.target.value }))
                }
                className="rounded-lg border border-neutral-300 px-3 py-2"
                placeholder="Kosong = tanpa batas"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-neutral-700">Cabang</span>
              <select
                value={form.outletId}
                onChange={(e) =>
                  setForm((f) => ({ ...f, outletId: e.target.value }))
                }
                className="rounded-lg border border-neutral-300 px-3 py-2"
              >
                <option value="">Semua cabang</option>
                {data.outlet.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nama}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.aktif}
              onChange={(e) =>
                setForm((f) => ({ ...f, aktif: e.target.checked }))
              }
            />
            Aktif (tampil di kasir bila dalam masa berlaku)
          </label>
        </form>
      </Modal>
    </div>
  )
}