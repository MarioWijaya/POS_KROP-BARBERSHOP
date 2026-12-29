import {
  useCallback,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import {
  Baby,
  Brush,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Crown,
  Droplets,
  Heart,
  Lock,
  Package,
  Palette,
  Scissors,
  Sparkles,
  SprayCan,
  Star,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { useAsyncData } from '../../../lib/hooks/useAsyncData'
import { pesanError } from '../../../lib/errors'
import { formatRupiah, hariIniWita, toInt } from '../../../lib/format'
import {
  cariAturanBerlaku,
  formatAturanKomisi,
  type AturanKomisi,
} from '../../../lib/komisi'
import { setKomisiSasaran } from '../../../lib/payroll'
import type { Database } from '../../../types/database'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Switch } from '../../../components/ui/switch'
import {
  metaLayanan,
  setMetaLayanan,
} from '../../../lib/master-local'

type Layanan = Database['public']['Tables']['layanan']['Row']
type LayananInsert = Database['public']['Tables']['layanan']['Insert']
type Outlet = Database['public']['Tables']['outlet']['Row']
type HargaOutlet = Database['public']['Tables']['harga_layanan_outlet']['Row']
type ModeKomisi = Database['public']['Enums']['mode_komisi']

type View = 'daftar' | 'form'

const KATEGORI_PILLS = [
  'Haircut',
  'Warna',
  'Perawatan',
  'Paket',
  'Add-ons',
  'Lainnya',
] as const

const IKON_OPSI: { id: string; Icon: LucideIcon }[] = [
  { id: 'scissors', Icon: Scissors },
  { id: 'sparkles', Icon: Sparkles },
  { id: 'droplets', Icon: Droplets },
  { id: 'wind', Icon: Wind },
  { id: 'crown', Icon: Crown },
  { id: 'baby', Icon: Baby },
  { id: 'brush', Icon: Brush },
  { id: 'spray', Icon: SprayCan },
  { id: 'palette', Icon: Palette },
  { id: 'star', Icon: Star },
  { id: 'zap', Icon: Zap },
  { id: 'heart', Icon: Heart },
  { id: 'package', Icon: Package },
]

function ikonUntuk(id?: string) {
  return IKON_OPSI.find((o) => o.id === id)?.Icon ?? Scissors
}

function IkonLayanan({ id, className }: { id?: string; className?: string }) {
  const Icon = ikonUntuk(id)
  return <Icon className={className} />
}

type FormState = {
  id: string | null
  nama: string
  kategori: string
  ikon: string
  harga_dasar: string
  durasi_menit: string
  aktif: boolean
  modeKomisi: ModeKomisi
  nilaiKomisi: string
  hargaOutlet: Record<string, string>
}

function formKosong(hargaOutlet: Record<string, string>): FormState {
  return {
    id: null,
    nama: '',
    kategori: 'Haircut',
    ikon: 'scissors',
    harga_dasar: '',
    durasi_menit: '30',
    aktif: true,
    modeKomisi: 'nominal',
    nilaiKomisi: '',
    hargaOutlet,
  }
}

async function muatData() {
  const [layananRes, aturanRes, outletRes, hargaRes] = await Promise.all([
    supabase.from('layanan').select('*').order('nama', { ascending: true }),
    supabase.from('aturan_komisi').select('*').eq('jenis', 'layanan'),
    supabase.from('outlet').select('*').eq('aktif', true).order('nama'),
    supabase.from('harga_layanan_outlet').select('*'),
  ])
  if (layananRes.error) throw layananRes.error
  if (aturanRes.error) throw aturanRes.error
  if (outletRes.error) throw outletRes.error
  if (hargaRes.error) throw hargaRes.error
  return {
    layanan: layananRes.data ?? [],
    aturan: aturanRes.data ?? [],
    outlet: outletRes.data ?? [],
    harga: hargaRes.data ?? [],
  }
}

function KpiRingkas({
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

export function LayananPage() {
  const { data, loading, error, reload } = useAsyncData(muatData, {
    layanan: [] as Layanan[],
    aturan: [] as AturanKomisi[],
    outlet: [] as Outlet[],
    harga: [] as HargaOutlet[],
  })
  const today = useMemo(() => hariIniWita(), [])
  const [view, setView] = useState<View>('daftar')
  const [form, setForm] = useState<FormState>(() => formKosong({}))
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [outletBuka, setOutletBuka] = useState<Record<string, boolean>>({})
  const [terbuka, setTerbuka] = useState<Record<string, boolean>>({})
  const [cari, setCari] = useState('')

  const hargaMapKosong = useCallback(() => {
    const map: Record<string, string> = {}
    for (const o of data.outlet) map[o.id] = ''
    return map
  }, [data.outlet])

  const layananFilter = useMemo(() => {
    const q = cari.trim().toLowerCase()
    if (!q) return data.layanan
    return data.layanan.filter(
      (l) =>
        l.nama.toLowerCase().includes(q) ||
        (l.kategori ?? '').toLowerCase().includes(q),
    )
  }, [cari, data.layanan])

  const ringkasan = useMemo(() => {
    const aktif = data.layanan.filter((l) => l.aktif).length
    return { total: data.layanan.length, aktif }
  }, [data.layanan])

  function bukaTambah() {
    setForm(formKosong(hargaMapKosong()))
    setFormError(null)
    setOutletBuka({})
    setView('form')
  }

  function bukaUbah(row: Layanan) {
    const aturan = cariAturanBerlaku(data.aturan, 'layanan', row.id, today)
    const meta = metaLayanan(row.id)
    const hargaOutlet = hargaMapKosong()
    for (const h of data.harga.filter((x) => x.layanan_id === row.id)) {
      hargaOutlet[h.outlet_id] = String(h.harga)
    }
    setForm({
      id: row.id,
      nama: row.nama,
      kategori: row.kategori || 'Haircut',
      ikon: meta.ikon ?? 'scissors',
      harga_dasar: String(row.harga_dasar),
      durasi_menit: String(row.durasi_menit),
      aktif: row.aktif,
      modeKomisi: aturan?.mode ?? 'nominal',
      nilaiKomisi: String(
        aturan?.mode === 'persen'
          ? (aturan.persen ?? '')
          : (aturan?.nominal ?? ''),
      ),
      hargaOutlet,
    })
    setFormError(null)
    setOutletBuka({})
    setView('form')
  }

  async function simpan(event: FormEvent) {
    event.preventDefault()
    setFormError(null)

    const harga = toInt(form.harga_dasar)
    const durasi =
      form.durasi_menit.trim() === '' ? 0 : toInt(form.durasi_menit)
    const nilaiKomisi = toInt(form.nilaiKomisi)

    if (!form.nama.trim()) {
      setFormError('Nama layanan wajib diisi.')
      return
    }
    if (harga === null || harga < 0) {
      setFormError('Harga dasar harus angka bulat rupiah.')
      return
    }
    if (durasi === null || durasi < 0) {
      setFormError('Durasi harus angka bulat menit.')
      return
    }
    if (form.nilaiKomisi.trim() !== '' && (nilaiKomisi === null || nilaiKomisi < 0)) {
      setFormError('Komisi per kepala harus angka bulat ≥ 0.')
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
    try {
      let layananId = form.id
      if (layananId) {
        const res = await supabase
          .from('layanan')
          .update(payload)
          .eq('id', layananId)
        if (res.error) throw res.error
      } else {
        const res = await supabase
          .from('layanan')
          .insert(payload)
          .select('id')
          .single()
        if (res.error) throw res.error
        layananId = res.data.id
      }

      setMetaLayanan(layananId, { ikon: form.ikon })

      if (nilaiKomisi !== null) {
        await setKomisiSasaran({
          jenis: 'layanan',
          sasaranId: layananId,
          mode: form.modeKomisi,
          berlakuMulai: today,
          nilai: nilaiKomisi,
          label: `Komisi: ${form.nama.trim()}`,
        })
      }

      for (const outlet of data.outlet) {
        const custom = form.hargaOutlet[outlet.id]?.trim() ?? ''
        const row = data.harga.find(
          (h) => h.layanan_id === layananId && h.outlet_id === outlet.id,
        )
        if (!custom) {
          if (row) {
            const del = await supabase
              .from('harga_layanan_outlet')
              .delete()
              .eq('layanan_id', layananId)
              .eq('outlet_id', outlet.id)
            if (del.error) throw del.error
          }
          continue
        }
        const hargaOutlet = toInt(custom)
        if (hargaOutlet === null || hargaOutlet < 0) {
          throw new Error(`Harga ${outlet.nama} tidak valid.`)
        }
        const upsert = await supabase.from('harga_layanan_outlet').upsert(
          {
            layanan_id: layananId,
            outlet_id: outlet.id,
            harga: hargaOutlet,
          },
          { onConflict: 'layanan_id,outlet_id' },
        )
        if (upsert.error) throw upsert.error
      }

      setView('daftar')
      await reload()
    } catch (err) {
      setFormError(pesanError(err))
    } finally {
      setSaving(false)
    }
  }

  if (view === 'form') {
    return (
      <div className="pos-page w-full max-w-3xl">
        <button
          type="button"
          onClick={() => setView('daftar')}
          className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-neutral-700 hover:text-neutral-900"
        >
          <ChevronLeft className="size-4" />
          Kembali ke daftar
        </button>
        <h1 className="text-2xl font-bold text-[#171717]">
          {form.id ? 'Ubah Katalog' : 'Tambah Katalog'}
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Lengkapi profil layanan, harga dasar, komisi barber, dan tarif per outlet.
        </p>

        <form className="mt-6 space-y-6" onSubmit={simpan}>
          <section className="rounded-2xl border border-[#eaecef] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Profil layanan
            </p>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full bg-neutral-100">
                <IkonLayanan id={form.ikon} className="size-6 text-neutral-700" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-neutral-800">Pilih ikon</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {IKON_OPSI.map(({ id, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setForm({ ...form, ikon: id })}
                      className={`flex size-9 items-center justify-center rounded-lg border ${
                        form.ikon === id
                          ? 'border-[#171717] bg-neutral-900 text-white'
                          : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                      }`}
                      aria-label={id}
                    >
                      <Icon className="size-4" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="mt-4 block text-sm font-medium text-neutral-800">
              Nama layanan
              <input
                required
                placeholder="Contoh: Haircut Premium"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-base"
              />
            </label>

            <div className="mt-4">
              <p className="text-sm font-medium text-neutral-800">Kategori</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {KATEGORI_PILLS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setForm({ ...form, kategori: k })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      form.kategori === k
                        ? 'bg-[#171717] text-white'
                        : 'border border-neutral-300 bg-white text-neutral-700'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-neutral-800">
                Harga dasar (Rp)
                <input
                  inputMode="numeric"
                  required
                  placeholder="Contoh: 85000"
                  value={form.harga_dasar}
                  onChange={(e) =>
                    setForm({ ...form, harga_dasar: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-base"
                />
                <span className="mt-1 block text-xs text-neutral-500">
                  Dipakai kasir bila tidak ada harga khusus outlet.
                </span>
              </label>
              <label className="block text-sm font-medium text-neutral-800">
                Estimasi durasi (menit)
                <input
                  inputMode="numeric"
                  placeholder="30"
                  value={form.durasi_menit}
                  onChange={(e) =>
                    setForm({ ...form, durasi_menit: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-base"
                />
              </label>
            </div>
          </section>

          <section className="rounded-2xl border border-[#eaecef] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-neutral-900">
                Komisi per kepala
              </p>
              <Lock className="size-4 text-neutral-400" aria-hidden />
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              Override komisi untuk layanan ini (menggantikan default Payroll).
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="text-sm font-medium text-neutral-800">
                Mode
                <select
                  value={form.modeKomisi}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      modeKomisi: e.target.value as ModeKomisi,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2 text-base"
                >
                  <option value="nominal">Nominal (Rp)</option>
                  <option value="persen">Persen (%)</option>
                </select>
              </label>
              <label className="sm:col-span-2 text-sm font-medium text-neutral-800">
                Nilai {form.modeKomisi === 'persen' ? '(%)' : '(Rp)'}
                <input
                  inputMode="numeric"
                  placeholder={
                    form.modeKomisi === 'persen'
                      ? 'Kosong = ikut default'
                      : 'Kosong = ikut default'
                  }
                  value={form.nilaiKomisi}
                  onChange={(e) =>
                    setForm({ ...form, nilaiKomisi: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-base"
                />
              </label>
            </div>
          </section>

          <section className="rounded-2xl border border-[#eaecef] bg-white p-5">
            <p className="text-sm font-semibold text-neutral-900">Tarif per outlet</p>
            <p className="mt-1 text-xs text-neutral-500">
              Kosongkan untuk memakai harga dasar. Isi hanya outlet yang berbeda.
            </p>
            <div className="mt-4 space-y-2">
              {data.outlet.map((outlet) => {
                const buka = outletBuka[outlet.id] ?? false
                return (
                  <div
                    key={outlet.id}
                    className="rounded-xl border border-neutral-200"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOutletBuka({ ...outletBuka, [outlet.id]: !buka })
                      }
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-neutral-900"
                    >
                      {outlet.nama}
                      {buka ? (
                        <ChevronUp className="size-4 text-neutral-500" />
                      ) : (
                        <ChevronDown className="size-4 text-neutral-500" />
                      )}
                    </button>
                    {buka ? (
                      <div className="border-t border-neutral-100 px-4 pb-4 pt-2">
                        <label className="block text-xs font-medium text-neutral-600">
                          Harga khusus (Rp) — opsional
                          <input
                            inputMode="numeric"
                            placeholder={`Default ${form.harga_dasar || 'harga dasar'}`}
                            value={form.hargaOutlet[outlet.id] ?? ''}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                hargaOutlet: {
                                  ...form.hargaOutlet,
                                  [outlet.id]: e.target.value,
                                },
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                          />
                        </label>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#eaecef] bg-white px-5 py-4">
            <div>
              <p className="text-sm font-semibold text-neutral-900">Layanan aktif</p>
              <p className="text-xs text-neutral-500">Tampil di kasir bila aktif.</p>
            </div>
            <Switch
              checked={form.aktif}
              onCheckedChange={(v) => setForm({ ...form, aktif: Boolean(v) })}
            />
          </div>

          {formError ? <Alert tone="error">{formError}</Alert> : null}

          <div className="flex flex-wrap gap-3 pb-8">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#171717] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? 'Menyimpan…' : 'Simpan'}
            </button>
            <button
              type="button"
              onClick={() => setView('daftar')}
              className="rounded-xl border border-neutral-300 px-6 py-2.5 text-sm font-semibold text-neutral-800"
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    )
  }

  return (
    <div className="pos-page w-full">
      <PageHeader
        description={`${ringkasan.aktif} aktif · ${ringkasan.total} layanan di katalog`}
        actions={
          <button
            type="button"
            onClick={bukaTambah}
            className="rounded-lg bg-[#171717] px-4 py-2 text-sm font-semibold text-white"
          >
            Tambah Katalog
          </button>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <KpiRingkas label="Total layanan" utama={String(ringkasan.total)} bawah="Semua katalog" />
        <KpiRingkas label="Aktif" utama={String(ringkasan.aktif)} bawah="Tampil di kasir" />
        <KpiRingkas
          label="Outlet"
          utama={String(data.outlet.length)}
          bawah="Tarif bisa per cabang"
        />
      </div>

      <div className="mb-4">
        <input
          type="search"
          placeholder="Cari layanan atau kategori…"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          className="w-full max-w-md rounded-xl border border-neutral-300 px-3 py-2 text-sm"
        />
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? (
        <p className="text-sm text-neutral-500">Memuat layanan…</p>
      ) : layananFilter.length === 0 ? (
        <EmptyState message="Belum ada layanan. Tambahkan katalog pertama." />
      ) : (
        <div className="space-y-3">
          {layananFilter.map((row, index) => {
            const aturan = cariAturanBerlaku(
              data.aturan,
              'layanan',
              row.id,
              today,
            )
            const meta = metaLayanan(row.id)
            const buka = terbuka[row.id] ?? index === 0
            const hargaRows = data.harga.filter((h) => h.layanan_id === row.id)
            return (
              <article
                key={row.id}
                className="rounded-2xl border border-[#eaecef] bg-white"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="flex min-w-0 flex-1 gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100">
                      <IkonLayanan id={meta.ikon} className="size-5 text-neutral-700" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
                        Layanan {index + 1}
                      </p>
                      <h2 className="truncate text-base font-semibold text-[#171717]">
                        {row.nama}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                        {row.kategori ? (
                          <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-medium">
                            {row.kategori}
                          </span>
                        ) : null}
                        <span>{row.durasi_menit} menit</span>
                        <span className="tabular-nums">
                          {formatRupiah(row.harga_dasar)}
                        </span>
                        <span>· {formatAturanKomisi(aturan, 'kepala')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        row.aktif
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-neutral-100 text-neutral-500'
                      }`}
                    >
                      {row.aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <button
                      type="button"
                      onClick={() => bukaUbah(row)}
                      className="rounded-lg bg-[#171717] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTerbuka({ ...terbuka, [row.id]: !buka })
                      }
                      className="rounded-lg border border-neutral-300 px-2 py-1.5 text-neutral-700"
                      aria-expanded={buka}
                    >
                      {buka ? (
                        <ChevronUp className="size-4" />
                      ) : (
                        <ChevronDown className="size-4" />
                      )}
                    </button>
                  </div>
                </div>
                {buka ? (
                  <div className="border-t border-neutral-100 px-4 pb-4 pt-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Tarif per outlet
                    </p>
                    <ul className="mt-2 space-y-1 text-sm">
                      {data.outlet.map((o) => {
                        const khusus = hargaRows.find((h) => h.outlet_id === o.id)
                        const harga = khusus?.harga ?? row.harga_dasar
                        return (
                          <li
                            key={o.id}
                            className="flex justify-between gap-2 text-neutral-700"
                          >
                            <span>{o.nama}</span>
                            <span className="tabular-nums font-medium">
                              {formatRupiah(harga)}
                              {khusus ? (
                                <span className="ml-1 text-xs font-normal text-neutral-500">
                                  khusus
                                </span>
                              ) : null}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ) : null}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
