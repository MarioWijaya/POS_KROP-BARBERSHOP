import {
  useCallback,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { ChevronLeft, FlaskConical, Wrench } from 'lucide-react'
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
import { useAuth } from '../../../auth/useAuth'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Modal } from '../../../components/ui/Modal'
import { Switch } from '../../../components/ui/switch'
import {
  metaProduk,
  setMetaProduk,
  type JenisProdukUi,
} from '../../../lib/master-local'

type Produk = Database['public']['Tables']['produk']['Row']
type ProdukInsert = Database['public']['Tables']['produk']['Insert']
type Outlet = Database['public']['Tables']['outlet']['Row']
type StokOutlet = Database['public']['Tables']['stok_outlet']['Row']
type ModeKomisi = Database['public']['Enums']['mode_komisi']

type View = 'daftar' | 'form'

const KATEGORI_PRODUK = [
  'Pomade & Wax',
  'Shampoo',
  'Aftershave',
  'Alat potong',
  'Consumable',
  'Lainnya',
] as const

type FormState = {
  id: string | null
  nama: string
  jenis: JenisProdukUi
  sku: string
  kategori: string
  harga_jual: string
  harga_modal: string
  batas_stok_minimum: string
  catatan: string
  aktif: boolean
  modeKomisi: ModeKomisi
  nilaiKomisi: string
  stokOutletId: string
  stokAwal: string
}

function formKosong(outletId: string): FormState {
  return {
    id: null,
    nama: '',
    jenis: 'bahan',
    sku: '',
    kategori: 'Pomade & Wax',
    harga_jual: '',
    harga_modal: '',
    batas_stok_minimum: '5',
    catatan: '',
    aktif: true,
    modeKomisi: 'nominal',
    nilaiKomisi: '',
    stokOutletId: outletId,
    stokAwal: '',
  }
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
    ? data.outlet.filter((o) => o.aktif)
    : data.outlet.filter((o) => o.id === outletId)
  const outletDefault = outletTerlihat[0]?.id ?? data.outlet[0]?.id ?? ''

  const [view, setView] = useState<View>('daftar')
  const [cari, setCari] = useState('')
  const [form, setForm] = useState<FormState>(() => formKosong(''))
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

  const ringkasan = useMemo(() => {
    let stokRendah = 0
    for (const p of data.produk) {
      for (const o of outletTerlihat) {
        const jumlah =
          data.stok.find((s) => s.produk_id === p.id && s.outlet_id === o.id)
            ?.jumlah ?? 0
        if (jumlah <= p.batas_stok_minimum) stokRendah += 1
      }
    }
    return {
      total: data.produk.length,
      aktif: data.produk.filter((p) => p.aktif).length,
      stokRendah,
    }
  }, [data.produk, data.stok, outletTerlihat])

  const produkFilter = useMemo(() => {
    const q = cari.trim().toLowerCase()
    if (!q) return data.produk
    return data.produk.filter((p) => {
      const meta = metaProduk(p.id)
      return (
        p.nama.toLowerCase().includes(q) ||
        (meta.sku ?? '').toLowerCase().includes(q) ||
        (meta.kategori ?? '').toLowerCase().includes(q)
      )
    })
  }, [cari, data.produk])

  const marginPreview = useMemo(() => {
    const jual = toInt(form.harga_jual)
    const modal = form.harga_modal.trim() === '' ? 0 : toInt(form.harga_modal)
    if (jual === null || modal === null || jual <= 0) return null
    const selisih = jual - modal
    const persen = Math.round((selisih / jual) * 100)
    return { selisih, persen }
  }, [form.harga_jual, form.harga_modal])

  const bukaTambah = useCallback(() => {
    setForm(formKosong(outletDefault))
    setFormError(null)
    setView('form')
  }, [outletDefault])

  function bukaUbah(row: Produk) {
    const meta = metaProduk(row.id)
    const aturan = cariAturanBerlaku(data.aturan, 'produk', row.id, today)
    setForm({
      id: row.id,
      nama: row.nama,
      jenis: meta.jenis ?? 'bahan',
      sku: meta.sku ?? '',
      kategori: meta.kategori ?? 'Pomade & Wax',
      harga_jual: String(row.harga_jual),
      harga_modal: String(row.harga_modal),
      batas_stok_minimum: String(row.batas_stok_minimum),
      catatan: meta.catatan ?? '',
      aktif: row.aktif,
      modeKomisi: aturan?.mode ?? 'nominal',
      nilaiKomisi: String(
        aturan?.mode === 'persen'
          ? (aturan.persen ?? '')
          : (aturan?.nominal ?? ''),
      ),
      stokOutletId: outletDefault,
      stokAwal: '',
    })
    setFormError(null)
    setView('form')
  }

  async function bacaStok(
    produkId: string,
    oid: string,
  ): Promise<number | null> {
    const { data: row, error: err } = await supabase
      .from('stok_outlet')
      .select('jumlah')
      .eq('produk_id', produkId)
      .eq('outlet_id', oid)
      .maybeSingle()
    if (err) throw err
    return row ? (row.jumlah as number) : null
  }

  async function terapkanStok(
    produkId: string,
    oid: string,
    jumlahBaru: number,
    catatan: string,
  ) {
    const jumlahLama = (await bacaStok(produkId, oid)) ?? 0
    const perubahan = jumlahBaru - jumlahLama
    if (perubahan === 0) return
    const gerak = await supabase.from('gerakan_stok').insert({
      produk_id: produkId,
      outlet_id: oid,
      perubahan,
      stok_setelah: jumlahBaru,
      alasan: 'penyesuaian',
      catatan: catatan.trim() || null,
    })
    if (gerak.error) throw gerak.error
    const setelahTrigger = (await bacaStok(produkId, oid)) ?? 0
    if (setelahTrigger !== jumlahBaru) {
      const res = await supabase.from('stok_outlet').upsert(
        {
          produk_id: produkId,
          outlet_id: oid,
          jumlah: jumlahBaru,
        },
        { onConflict: 'produk_id,outlet_id' },
      )
      if (res.error) throw res.error
    }
  }

  async function simpan(event: FormEvent) {
    event.preventDefault()
    if (!isPemilik && !form.id) {
      setFormError('Hanya pemilik yang menambah produk baru.')
      return
    }
    setFormError(null)

    const hargaJual = toInt(form.harga_jual)
    const hargaModal =
      form.harga_modal.trim() === '' ? 0 : toInt(form.harga_modal)
    const batas =
      form.batas_stok_minimum.trim() === '' ? 0 : toInt(form.batas_stok_minimum)
    const nilaiKomisi = toInt(form.nilaiKomisi)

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
    if (form.nilaiKomisi.trim() !== '' && (nilaiKomisi === null || nilaiKomisi < 0)) {
      setFormError('Komisi barber harus angka bulat ≥ 0.')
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
    try {
      let produkId = form.id
      if (produkId) {
        const res = await supabase.from('produk').update(payload).eq('id', produkId)
        if (res.error) throw res.error
      } else {
        const res = await supabase
          .from('produk')
          .insert(payload)
          .select('id')
          .single()
        if (res.error) throw res.error
        produkId = res.data.id
        const stokAwal = form.stokAwal.trim() === '' ? null : toInt(form.stokAwal)
        if (stokAwal !== null && stokAwal >= 0 && form.stokOutletId) {
          await terapkanStok(
            produkId,
            form.stokOutletId,
            stokAwal,
            'Stok awal produk',
          )
        }
      }

      setMetaProduk(produkId, {
        sku: form.sku.trim() || undefined,
        jenis: form.jenis,
        kategori: form.kategori,
        catatan: form.catatan.trim() || undefined,
      })

      if (isPemilik && nilaiKomisi !== null) {
        await setKomisiSasaran({
          jenis: 'produk',
          sasaranId: produkId,
          mode: form.modeKomisi,
          berlakuMulai: today,
          nilai: nilaiKomisi,
          label: `Komisi: ${form.nama.trim()}`,
        })
      }

      setView('daftar')
      await reload()
    } catch (err) {
      setFormError(pesanError(err))
    } finally {
      setSaving(false)
    }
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

  async function simpanStok(event: FormEvent) {
    event.preventDefault()
    if (!stokTarget) return
    setStokError(null)
    const jumlahBaru = toInt(stokJumlah)
    if (jumlahBaru === null || jumlahBaru < 0) {
      setStokError('Jumlah stok harus angka bulat ≥ 0.')
      return
    }
    setStokSaving(true)
    try {
      await terapkanStok(
        stokTarget.produk.id,
        stokTarget.outlet.id,
        jumlahBaru,
        stokCatatan,
      )
      setStokTarget(null)
      await reload()
    } catch (err) {
      setStokError(pesanError(err))
    } finally {
      setStokSaving(false)
    }
  }

  if (view === 'form') {
    return (
      <div className="pos-page w-full max-w-3xl">
        <button
          type="button"
          onClick={() => setView('daftar')}
          className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-neutral-700"
        >
          <ChevronLeft className="size-4" />
          Kembali ke daftar
        </button>
        <h1 className="text-2xl font-bold text-[#171717]">
          {form.id ? 'Ubah Produk' : 'Tambah Produk'}
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Harga, margin, komisi barber, dan stok awal (bila produk baru).
        </p>

        <form className="mt-6 space-y-6" onSubmit={simpan}>
          <section className="rounded-2xl border border-[#eaecef] bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Jenis produk
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'bahan' as const, label: 'Bahan', Icon: FlaskConical },
                  { id: 'alat' as const, label: 'Alat', Icon: Wrench },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setForm({ ...form, jenis: id })}
                  className={`flex flex-col items-center gap-2 rounded-xl border px-4 py-5 text-sm font-semibold ${
                    form.jenis === id
                      ? 'border-[#171717] bg-neutral-900 text-white'
                      : 'border-neutral-200 bg-white text-neutral-800'
                  }`}
                >
                  <Icon className="size-6" />
                  {label}
                </button>
              ))}
            </div>

            <label className="mt-4 block text-sm font-medium text-neutral-800">
              Nama produk
              <input
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-base"
              />
            </label>
            <label className="mt-4 block text-sm font-medium text-neutral-800">
              SKU / kode (opsional, lokal)
              <input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="PRD-001"
                className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-base"
              />
            </label>
            <div className="mt-4">
              <p className="text-sm font-medium text-neutral-800">Kategori</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {KATEGORI_PRODUK.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setForm({ ...form, kategori: k })}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      form.kategori === k
                        ? 'bg-[#171717] text-white'
                        : 'border border-neutral-300 text-neutral-700'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#eaecef] bg-white p-5">
            <p className="text-sm font-semibold text-neutral-900">Harga</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-neutral-800">
                Harga jual (Rp)
                <input
                  inputMode="numeric"
                  required
                  value={form.harga_jual}
                  onChange={(e) =>
                    setForm({ ...form, harga_jual: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2.5"
                />
              </label>
              <label className="text-sm font-medium text-neutral-800">
                Harga modal (Rp)
                <input
                  inputMode="numeric"
                  value={form.harga_modal}
                  onChange={(e) =>
                    setForm({ ...form, harga_modal: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2.5"
                />
              </label>
            </div>
            {marginPreview ? (
              <p className="mt-3 text-sm text-neutral-600">
                Margin kotor{' '}
                <span className="font-semibold text-[#171717]">
                  {formatRupiah(marginPreview.selisih)} ({marginPreview.persen}%)
                </span>
              </p>
            ) : null}
            <label className="mt-4 block text-sm font-medium text-neutral-800">
              Batas stok minimum
              <input
                inputMode="numeric"
                value={form.batas_stok_minimum}
                onChange={(e) =>
                  setForm({ ...form, batas_stok_minimum: e.target.value })
                }
                className="mt-1.5 w-full max-w-xs rounded-xl border border-neutral-300 px-3 py-2.5"
              />
            </label>
          </section>

          {isPemilik ? (
            <section className="rounded-2xl border border-[#eaecef] bg-white p-5">
              <p className="text-sm font-semibold text-neutral-900">
                Komisi barber
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <label className="text-sm font-medium">
                  Mode
                  <select
                    value={form.modeKomisi}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        modeKomisi: e.target.value as ModeKomisi,
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2"
                  >
                    <option value="nominal">Nominal</option>
                    <option value="persen">Persen</option>
                  </select>
                </label>
                <label className="sm:col-span-2 text-sm font-medium">
                  Nilai
                  <input
                    inputMode="numeric"
                    placeholder="Kosong = ikut default"
                    value={form.nilaiKomisi}
                    onChange={(e) =>
                      setForm({ ...form, nilaiKomisi: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2.5"
                  />
                </label>
              </div>
            </section>
          ) : null}

          {!form.id ? (
            <section className="rounded-2xl border border-[#eaecef] bg-white p-5">
              <p className="text-sm font-semibold text-neutral-900">Stok awal</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  Outlet
                  <select
                    value={form.stokOutletId}
                    onChange={(e) =>
                      setForm({ ...form, stokOutletId: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2"
                  >
                    {outletTerlihat.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.nama}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium">
                  Jumlah (unit)
                  <input
                    inputMode="numeric"
                    placeholder="Opsional"
                    value={form.stokAwal}
                    onChange={(e) =>
                      setForm({ ...form, stokAwal: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-neutral-300 px-3 py-2.5"
                  />
                </label>
              </div>
            </section>
          ) : null}

          <label className="block rounded-2xl border border-[#eaecef] bg-white p-5 text-sm font-medium text-neutral-800">
            Catatan internal
            <textarea
              rows={3}
              value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })}
              className="mt-2 w-full rounded-xl border border-neutral-300 px-3 py-2 text-base font-normal"
            />
          </label>

          <div className="flex items-center justify-between rounded-2xl border border-[#eaecef] bg-white px-5 py-4">
            <div>
              <p className="text-sm font-semibold">Produk aktif</p>
              <p className="text-xs text-neutral-500">Tampil di kasir</p>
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
              className="rounded-xl border border-neutral-300 px-6 py-2.5 text-sm font-semibold"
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
        description={`${ringkasan.aktif} aktif · ${ringkasan.total} produk`}
        actions={
          isPemilik ? (
            <button
              type="button"
              onClick={bukaTambah}
              className="rounded-lg bg-[#171717] px-4 py-2 text-sm font-semibold text-white"
            >
              Tambah Produk
            </button>
          ) : null
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <KpiRingkas label="Total produk" utama={String(ringkasan.total)} bawah="Katalog" />
        <KpiRingkas label="Aktif" utama={String(ringkasan.aktif)} bawah="Di kasir" />
        <KpiRingkas
          label="Stok rendah"
          utama={String(ringkasan.stokRendah)}
          bawah="Per outlet terlihat"
        />
      </div>

      <input
        type="search"
        placeholder="Cari nama, SKU, kategori…"
        value={cari}
        onChange={(e) => setCari(e.target.value)}
        className="mb-4 w-full max-w-md rounded-xl border border-neutral-300 px-3 py-2 text-sm"
      />

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? (
        <p className="text-sm text-neutral-500">Memuat produk…</p>
      ) : produkFilter.length === 0 ? (
        <EmptyState message="Belum ada produk." />
      ) : (
        <div className="space-y-4">
          {produkFilter.map((row) => {
            const meta = metaProduk(row.id)
            const aturan = cariAturanBerlaku(data.aturan, 'produk', row.id, today)
            return (
              <article
                key={row.id}
                className="rounded-2xl border border-[#eaecef] bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[#171717]">
                        {row.nama}
                      </h2>
                      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase">
                        {meta.jenis ?? 'bahan'}
                      </span>
                      {meta.sku ? (
                        <span className="text-xs text-neutral-500">{meta.sku}</span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-neutral-600">
                      Jual {formatRupiah(row.harga_jual)} · Modal{' '}
                      {formatRupiah(row.harga_modal)} · Komisi{' '}
                      {formatAturanKomisi(aturan, 'unit')}
                      {meta.kategori ? ` · ${meta.kategori}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        row.aktif
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-neutral-100 text-neutral-500'
                      }`}
                    >
                      {row.aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                    {isPemilik ? (
                      <button
                        type="button"
                        onClick={() => bukaUbah(row)}
                        className="rounded-lg bg-[#171717] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Ubah
                      </button>
                    ) : null}
                  </div>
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
                        className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 px-3 py-2 text-sm"
                      >
                        <div>
                          <p className="text-neutral-500">{outlet.nama}</p>
                          <p
                            className={`font-semibold tabular-nums ${
                              kurang ? 'text-amber-700' : 'text-neutral-900'
                            }`}
                          >
                            {jumlah} unit
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => bukaStok(row, outlet)}
                          className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium"
                        >
                          Sesuaikan
                        </button>
                      </div>
                    )
                  })}
                </div>
              </article>
            )
          })}
        </div>
      )}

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
          <label className="block text-sm font-medium">
            Jumlah stok baru (unit)
            <input
              inputMode="numeric"
              required
              value={stokJumlah}
              onChange={(e) => setStokJumlah(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm font-medium">
            Catatan (opsional)
            <textarea
              rows={3}
              value={stokCatatan}
              onChange={(e) => setStokCatatan(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
            />
          </label>
          {stokError ? <Alert tone="error">{stokError}</Alert> : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStokTarget(null)}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={stokSaving}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {stokSaving ? 'Menyimpan…' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
