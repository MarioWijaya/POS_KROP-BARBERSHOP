import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import { pesanError } from '../../lib/errors'
import { formatRupiah, formatTanggal, hariIniWita } from '../../lib/format'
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
import {
  TablePagination,
  gunakanPotonganHalaman,
} from '../../components/ui/TablePagination'
import { promoSedangBerlaku } from '../../lib/transaksi'

type Promo = Database['public']['Tables']['promo']['Row']

type FilterPromo = 'semua' | 'aktif' | 'berakhir' | 'nonaktif'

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

function hariSampaiBerakhir(berakhir: string | null): number | null {
  if (!berakhir) return null
  const end = new Date(`${berakhir.slice(0, 10)}T12:00:00Z`)
  if (Number.isNaN(end.getTime())) return null
  const now = new Date()
  const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  return diff
}

function labelBerakhir(row: Promo): string {
  if (!row.berakhir) return 'Tanpa batas'
  const hari = hariSampaiBerakhir(row.berakhir)
  if (hari !== null && hari < 0) return 'Selesai'
  if (hari !== null && hari <= 31) {
    return `Berakhir ${formatTanggal(row.berakhir).split(' ').slice(-2).join(' ').toUpperCase()}`
  }
  return `Berakhir ${formatTanggal(row.berakhir)}`
}

export function PromoPage() {
  const { data, loading, error, reload } = useAsyncData(muatDataPromo, {
    promo: [] as Promo[],
    promo_layanan: [] as Database['public']['Tables']['promo_layanan']['Row'][],
    layanan: [] as { id: string; nama: string; aktif: boolean }[],
    outlet: [] as { id: string; nama: string }[],
    totalDiskonDiberikan: 0,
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

  const [filter, setFilter] = useState<FilterPromo>('semua')
  const [cari, setCari] = useState('')
  const [halaman, setHalaman] = useState(1)
  const perHalaman = 6

  const ringkasan = useMemo(() => {
    const now = new Date()
    let aktifBerlaku = 0
    let hampirBerakhir = 0
    let totalPemakaian = 0
    let terlaris: Promo | null = null

    for (const row of data.promo) {
      totalPemakaian += row.terpakai
      const berlaku =
        row.aktif &&
        promoSedangBerlaku(row, row.outlet_id, now) &&
        (row.kuota === null || row.terpakai < row.kuota)
      if (berlaku) aktifBerlaku += 1
      const hari = row.berakhir ? hariSampaiBerakhir(row.berakhir) : null
      if (berlaku && hari !== null && hari >= 0 && hari < 14) hampirBerakhir += 1
      if (!terlaris || row.terpakai > terlaris.terpakai) terlaris = row
    }

    return {
      aktifBerlaku,
      hampirBerakhir,
      totalPemakaian,
      totalDiskon: data.totalDiskonDiberikan,
      terlaris,
    }
  }, [data.promo, data.totalDiskonDiberikan])

  const daftarFilter = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return data.promo.filter((row) => {
      const st = statusTampilanPromo(row)
      if (filter === 'aktif' && st.label !== 'Berlaku') return false
      if (filter === 'berakhir' && st.label !== 'Berakhir') return false
      if (filter === 'nonaktif' && row.aktif) return false
      if (!q) return true
      const kode = (row.kode ?? '').toLowerCase()
      return row.nama.toLowerCase().includes(q) || kode.includes(q)
    })
  }, [data.promo, filter, cari])

  const halamanPotong = gunakanPotonganHalaman(daftarFilter, halaman, perHalaman)

  useEffect(() => {
    setHalaman(1)
  }, [filter, cari, data.promo.length])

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

  const tabFilter: { id: FilterPromo; label: string }[] = [
    { id: 'semua', label: `Semua (${data.promo.length})` },
    { id: 'aktif', label: `Aktif (${ringkasan.aktifBerlaku})` },
    {
      id: 'berakhir',
      label: `Berakhir (${data.promo.filter((p) => statusTampilanPromo(p).label === 'Berakhir').length})`,
    },
    {
      id: 'nonaktif',
      label: `Nonaktif (${data.promo.filter((p) => !p.aktif).length})`,
    },
  ]

  return (
    <div className="pos-page w-full space-y-5">
      <PageHeader
        description={`${ringkasan.aktifBerlaku} aktif · ${data.promo.length} total promo`}
        actions={
          <button
            type="button"
            onClick={bukaTambah}
            className="rounded-lg bg-[#171717] px-4 py-2 text-sm font-semibold text-white"
          >
            Buat Promo
          </button>
        }
      />

      {error ? <Alert tone="error">{pesanError(error)}</Alert> : null}
      {formError && !modalOpen ? (
        <Alert tone="error">{formError}</Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiPromo
          label="Promo aktif"
          utama={String(ringkasan.aktifBerlaku)}
          bawah={
            ringkasan.hampirBerakhir > 0
              ? `${ringkasan.hampirBerakhir} berakhir < 14 hari`
              : 'Sedang berlaku'
          }
        />
        <KpiPromo
          label="Total pemakaian"
          utama={String(ringkasan.totalPemakaian)}
          bawah="Sepanjang waktu"
        />
        <KpiPromo
          label="Total diskon diberikan"
          utama={formatRupiah(ringkasan.totalDiskon)}
          bawah="Total hemat pelanggan"
        />
        <KpiPromo
          label="Promo terlaris"
          utama={ringkasan.terlaris?.kode ?? ringkasan.terlaris?.nama ?? '—'}
          bawah={
            ringkasan.terlaris
              ? `${ringkasan.terlaris.terpakai} kali dipakai`
              : 'Belum ada data'
          }
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap gap-1 rounded-full border border-[#eaecef] bg-white p-0.5"
          role="group"
          aria-label="Filter promo"
        >
          {tabFilter.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={[
                'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                filter === tab.id
                  ? 'bg-[#171717] text-white'
                  : 'text-neutral-600 hover:text-[#171717]',
              ].join(' ')}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder="Cari kode atau nama…"
          className="w-full max-w-xs rounded-lg border border-neutral-300 px-3 py-2 text-sm sm:w-64"
        />
      </div>

      {loading ? (
        <p className="text-sm text-neutral-600">Memuat promo…</p>
      ) : data.promo.length === 0 ? (
        <EmptyState message="Belum ada promo. Buat promo Grand Opening atau preset harian dari tombol di atas." />
      ) : daftarFilter.length === 0 ? (
        <EmptyState message="Tidak ada promo yang cocok dengan filter." />
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            {halamanPotong.potongan.map((row) => {
              const st = statusTampilanPromo(row)
              const layananTerpilih = (linkByPromo.get(row.id) ?? [])
                .map((id) => namaLayanan.get(id))
                .filter(Boolean)
              const kodeTampil = row.kode?.trim() || row.nama.slice(0, 8).toUpperCase()
              const subCakupan =
                row.cakupan === 'layanan_tertentu'
                  ? `${layananTerpilih.length} layanan`
                  : LABEL_CAKUPAN[row.cakupan].toLowerCase()

              return (
                <article
                  key={row.id}
                  className="rounded-2xl border border-[#eaecef] bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#171717]">
                          {kodeTampil}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${st.kelas}`}
                        >
                          {st.label === 'Berlaku' ? 'Aktif' : st.label}
                        </span>
                        <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[10px] font-bold uppercase text-neutral-600">
                          {row.jenis_potongan === 'persen'
                            ? `${row.besaran}%`
                            : 'Nominal'}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-[#171717]">
                        {row.nama}
                      </h3>
                      <p className="mt-1 text-sm text-neutral-600">
                        {row.jenis_potongan === 'persen'
                          ? `Diskon ${row.besaran}% untuk layanan`
                          : formatBesaranPromo(row.jenis_potongan, row.besaran)}
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500 capitalize">
                        {subCakupan}
                      </p>
                    </div>
                    <div className="text-right text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
                      <p>
                        Terpakai{' '}
                        <span className="text-[#171717]">
                          {row.terpakai}
                          {row.kuota !== null ? ` / ${row.kuota}` : ' / ∞'}
                        </span>
                      </p>
                      <p className="mt-1">{labelBerakhir(row)}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-[#f1f1f1] pt-3">
                    <button
                      type="button"
                      onClick={() => void onToggleAktif(row)}
                      className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
                    >
                      {row.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => bukaUbah(row)}
                      className="rounded-lg bg-[#171717] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Edit
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
          {daftarFilter.length > perHalaman ? (
            <TablePagination
              halaman={halamanPotong.halamanAktif}
              totalHalaman={halamanPotong.totalHalaman}
              totalItem={daftarFilter.length}
              perHalaman={perHalaman}
              onHalaman={setHalaman}
              labelItem="promo"
            />
          ) : null}
        </>
      )}

      <Modal
        open={modalOpen}
        title={form.id ? 'Ubah promo' : 'Buat Promo Baru'}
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
              {saving ? 'Menyimpan…' : 'Buat Promo'}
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

function KpiPromo({
  label,
  utama,
  bawah,
}: {
  label: string
  utama: string
  bawah: string
}) {
  return (
    <div className="rounded-2xl border border-[#eaecef] bg-white px-4 py-4">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
        {label}
      </p>
      <p className="mt-1 text-xl font-bold tabular-nums text-[#171717]">{utama}</p>
      <p className="mt-0.5 text-xs text-neutral-500">{bawah}</p>
    </div>
  )
}

