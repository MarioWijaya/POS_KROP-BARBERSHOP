import { useMemo, useState, type FormEvent } from 'react'
import {
  Copy,
  Link2,
  Search,
  UserPlus,
} from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { useAsyncData } from '../../../lib/hooks/useAsyncData'
import { pesanError } from '../../../lib/errors'
import { formatRupiah, formatTanggal, hariIniWita, toInt } from '../../../lib/format'
import type { Database } from '../../../types/database'
import type { Peran } from '../../../auth/types'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Modal } from '../../../components/ui/Modal'
import { Switch } from '../../../components/ui/switch'
import {
  keahlianBarber,
  pemilikMelayani,
  setKeahlianBarber,
  setPemilikMelayani,
} from '../../../lib/master-local'

type Barber = Database['public']['Tables']['barber']['Row']
type BarberInsert = Database['public']['Tables']['barber']['Insert']
type Outlet = Database['public']['Tables']['outlet']['Row']
type RiwayatGaji = Database['public']['Tables']['riwayat_gaji']['Row']
type Layanan = Database['public']['Tables']['layanan']['Row']

type PenggunaRow = Database['public']['Functions']['fn_daftar_pengguna']['Returns'][number]

type FilterPeran = 'semua' | Peran

type FormUndang = {
  email: string
  password: string
  nama: string
  peran: Peran
  outlet_id: string
}

type FormBarber = {
  id: string | null
  nama: string
  kontak: string
  outlet_id: string
  tanggal_mulai: string
  aktif: boolean
  gaji_pokok: string
}

async function muatData() {
  const [penggunaRes, barberRes, outletRes, gajiRes, layananRes] =
    await Promise.all([
      supabase.rpc('fn_daftar_pengguna'),
      supabase.from('barber').select('*').order('nama', { ascending: true }),
      supabase.from('outlet').select('*').order('nama', { ascending: true }),
      supabase.from('riwayat_gaji').select('*').order('berlaku_mulai', {
        ascending: false,
      }),
      supabase.from('layanan').select('id, nama, aktif').eq('aktif', true).order('nama'),
    ])
  if (penggunaRes.error) throw penggunaRes.error
  if (barberRes.error) throw barberRes.error
  if (outletRes.error) throw outletRes.error
  if (gajiRes.error) throw gajiRes.error
  if (layananRes.error) throw layananRes.error
  return {
    pengguna: penggunaRes.data ?? [],
    barber: barberRes.data ?? [],
    outlet: outletRes.data ?? [],
    gaji: gajiRes.data ?? [],
    layanan: layananRes.data ?? [],
  }
}

function gajiBerlaku(rows: RiwayatGaji[], barberId: string, tanggal: string) {
  return (
    rows
      .filter((g) => g.barber_id === barberId && g.berlaku_mulai <= tanggal)
      .reduce<RiwayatGaji | null>(
        (best, row) =>
          !best || row.berlaku_mulai > best.berlaku_mulai ? row : best,
        null,
      ) ?? null
  )
}

function labelPeran(peran: Peran) {
  if (peran === 'pemilik') return 'Pemilik'
  if (peran === 'kasir') return 'Kasir'
  return 'Barber'
}

function warnaPeran(peran: Peran) {
  if (peran === 'pemilik') return 'bg-violet-50 text-violet-800'
  if (peran === 'kasir') return 'bg-sky-50 text-sky-800'
  return 'bg-amber-50 text-amber-900'
}

function KpiKaryawan({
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

export function KaryawanPage() {
  const today = useMemo(() => hariIniWita(), [])
  const { data, loading, error, reload } = useAsyncData(muatData, {
    pengguna: [] as PenggunaRow[],
    barber: [] as Barber[],
    outlet: [] as Outlet[],
    gaji: [] as RiwayatGaji[],
    layanan: [] as Pick<Layanan, 'id' | 'nama' | 'aktif'>[],
  })

  const [cari, setCari] = useState('')
  const [filter, setFilter] = useState<FilterPeran>('semua')
  const [undangOpen, setUndangOpen] = useState(false)
  const [undang, setUndang] = useState<FormUndang>({
    email: '',
    password: '',
    nama: '',
    peran: 'barber',
    outlet_id: '',
  })
  const [undangError, setUndangError] = useState<string | null>(null)
  const [undangSaving, setUndangSaving] = useState(false)
  const [salinOk, setSalinOk] = useState(false)

  const [editPengguna, setEditPengguna] = useState<PenggunaRow | null>(null)
  const [editNama, setEditNama] = useState('')
  const [editPeran, setEditPeran] = useState<Peran>('barber')
  const [editOutlet, setEditOutlet] = useState('')
  const [editAktif, setEditAktif] = useState(true)
  const [editError, setEditError] = useState<string | null>(null)
  const [editSaving, setEditSaving] = useState(false)

  const [barberModal, setBarberModal] = useState(false)
  const [formBarber, setFormBarber] = useState<FormBarber>({
    id: null,
    nama: '',
    kontak: '',
    outlet_id: '',
    tanggal_mulai: today,
    aktif: true,
    gaji_pokok: '',
  })
  const [barberError, setBarberError] = useState<string | null>(null)
  const [barberSaving, setBarberSaving] = useState(false)

  const [keahlianTarget, setKeahlianTarget] = useState<Barber | null>(null)
  const [keahlianIds, setKeahlianIds] = useState<string[]>([])
  const [gajiTarget, setGajiTarget] = useState<Barber | null>(null)
  const [gajiNominal, setGajiNominal] = useState('')
  const [gajiMulai, setGajiMulai] = useState(today)
  const [gajiError, setGajiError] = useState<string | null>(null)
  const [gajiSaving, setGajiSaving] = useState(false)

  const linkDaftar =
    typeof window !== 'undefined'
      ? `${window.location.origin}/daftar`
      : '/daftar'

  const kpi = useMemo(() => {
    const p = data.pengguna
    return {
      total: p.length,
      pemilik: p.filter((x) => x.peran === 'pemilik').length,
      kasir: p.filter((x) => x.peran === 'kasir').length,
      barber: p.filter((x) => x.peran === 'barber').length,
    }
  }, [data.pengguna])

  const daftarTampil = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return data.pengguna.filter((row) => {
      if (filter !== 'semua' && row.peran !== filter) return false
      if (!q) return true
      return (
        row.nama.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        (row.outlet_nama ?? '').toLowerCase().includes(q)
      )
    })
  }, [cari, filter, data.pengguna])

  function barberUntukPengguna(penggunaId: string) {
    return data.barber.find((b) => b.pengguna_id === penggunaId) ?? null
  }

  function bukaUndang() {
    setUndang({
      email: '',
      password: '',
      nama: '',
      peran: 'barber',
      outlet_id: data.outlet[0]?.id ?? '',
    })
    setUndangError(null)
    setUndangOpen(true)
  }

  async function simpanUndang(event: FormEvent) {
    event.preventDefault()
    setUndangError(null)
    if (!undang.email.trim() || !undang.nama.trim()) {
      setUndangError('Email dan nama wajib diisi.')
      return
    }
    if (undang.password.length < 6) {
      setUndangError('Kata sandi minimal 6 karakter.')
      return
    }
    if (undang.peran !== 'pemilik' && !undang.outlet_id) {
      setUndangError('Kasir dan barber wajib memilih outlet.')
      return
    }
    setUndangSaving(true)
    const res = await supabase.rpc('fn_daftarkan_pengguna', {
      p_email: undang.email.trim(),
      p_password: undang.password,
      p_nama: undang.nama.trim(),
      p_peran: undang.peran,
      p_outlet_id: undang.outlet_id || undefined,
    })
    setUndangSaving(false)
    if (res.error) {
      setUndangError(pesanError(res.error))
      return
    }
    setUndangOpen(false)
    await reload()
  }

  function bukaEdit(row: PenggunaRow) {
    setEditPengguna(row)
    setEditNama(row.nama)
    setEditPeran(row.peran)
    setEditOutlet(row.outlet_id ?? '')
    setEditAktif(row.aktif)
    setEditError(null)
  }

  async function simpanEdit(event: FormEvent) {
    event.preventDefault()
    if (!editPengguna) return
    setEditError(null)
    if (editPeran !== 'pemilik' && !editOutlet) {
      setEditError('Kasir dan barber wajib memiliki outlet.')
      return
    }
    setEditSaving(true)
    const res = await supabase.rpc('fn_perbarui_pengguna', {
      p_id: editPengguna.id,
      p_nama: editNama.trim(),
      p_peran: editPeran,
      p_outlet_id: editOutlet || undefined,
      p_aktif: editAktif,
    })
    setEditSaving(false)
    if (res.error) {
      setEditError(pesanError(res.error))
      return
    }
    setEditPengguna(null)
    await reload()
  }

  function bukaBarberTambah() {
    setFormBarber({
      id: null,
      nama: '',
      kontak: '',
      outlet_id: data.outlet[0]?.id ?? '',
      tanggal_mulai: today,
      aktif: true,
      gaji_pokok: '',
    })
    setBarberError(null)
    setBarberModal(true)
  }

  async function simpanBarber(event: FormEvent) {
    event.preventDefault()
    setBarberError(null)
    if (!formBarber.nama.trim() || !formBarber.outlet_id) {
      setBarberError('Nama dan outlet wajib diisi.')
      return
    }
    const gajiAwal = toInt(formBarber.gaji_pokok)
    if (!formBarber.id && (gajiAwal === null || gajiAwal < 0)) {
      setBarberError('Gaji pokok awal harus angka bulat.')
      return
    }
    const payload: BarberInsert = {
      nama: formBarber.nama.trim(),
      kontak: formBarber.kontak.trim() || null,
      outlet_id: formBarber.outlet_id,
      tanggal_mulai: formBarber.tanggal_mulai,
      aktif: formBarber.aktif,
    }
    setBarberSaving(true)
    if (formBarber.id) {
      const res = await supabase.from('barber').update(payload).eq('id', formBarber.id)
      setBarberSaving(false)
      if (res.error) {
        setBarberError(pesanError(res.error))
        return
      }
    } else {
      const res = await supabase.from('barber').insert(payload).select('id').single()
      if (res.error) {
        setBarberSaving(false)
        setBarberError(pesanError(res.error))
        return
      }
      if (gajiAwal !== null && res.data) {
        await supabase.from('riwayat_gaji').insert({
          barber_id: res.data.id,
          gaji_pokok: gajiAwal,
          berlaku_mulai: formBarber.tanggal_mulai,
        })
      }
      setBarberSaving(false)
    }
    setBarberModal(false)
    await reload()
  }

  function bukaKeahlian(barber: Barber) {
    setKeahlianTarget(barber)
    setKeahlianIds(keahlianBarber(barber.id))
  }

  function simpanKeahlian() {
    if (!keahlianTarget) return
    setKeahlianBarber(keahlianTarget.id, keahlianIds)
    setKeahlianTarget(null)
  }

  async function salinLink() {
    try {
      await navigator.clipboard.writeText(linkDaftar)
      setSalinOk(true)
      setTimeout(() => setSalinOk(false), 2000)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="pos-page w-full">
      <PageHeader
        description={`${kpi.total} akun tim · kelola akses, barber, dan keahlian layanan`}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={salinLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-medium"
            >
              <Link2 className="size-4" />
              {salinOk ? 'Tersalin' : 'Link daftar'}
            </button>
            <button
              type="button"
              onClick={bukaUndang}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#171717] px-4 py-2 text-sm font-semibold text-white"
            >
              <UserPlus className="size-4" />
              Undang karyawan
            </button>
          </div>
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiKaryawan label="Total" utama={String(kpi.total)} bawah="Semua akun" />
        <KpiKaryawan label="Pemilik" utama={String(kpi.pemilik)} bawah="Akses penuh" />
        <KpiKaryawan label="Kasir" utama={String(kpi.kasir)} bawah="Kas & stok" />
        <KpiKaryawan label="Barber" utama={String(kpi.barber)} bawah="Komisi & gaji" />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            placeholder="Cari nama, email, outlet…"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className="w-full rounded-xl border border-neutral-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['semua', 'Semua'],
              ['pemilik', 'Pemilik'],
              ['kasir', 'Kasir'],
              ['barber', 'Barber'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                filter === id
                  ? 'bg-[#171717] text-white'
                  : 'border border-neutral-300 text-neutral-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? (
        <p className="text-sm text-neutral-500">Memuat karyawan…</p>
      ) : daftarTampil.length === 0 ? (
        <EmptyState message="Belum ada akun yang cocok dengan filter." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {daftarTampil.map((row) => {
            const profil = barberUntukPengguna(row.id)
            const gaji =
              profil && gajiBerlaku(data.gaji, profil.id, today)
            const keahlian = profil ? keahlianBarber(profil.id) : []
            const layananNama = keahlian
              .map((id) => data.layanan.find((l) => l.id === id)?.nama)
              .filter(Boolean)
            const melayani =
              row.peran === 'pemilik' ? pemilikMelayani(row.id) : false
            return (
              <article
                key={row.id}
                className="rounded-2xl border border-[#eaecef] bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-semibold text-[#171717]">
                        {row.nama}
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${warnaPeran(row.peran)}`}
                      >
                        {labelPeran(row.peran)}
                      </span>
                      {!row.aktif ? (
                        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-500">
                          Nonaktif
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 truncate text-sm text-neutral-600">{row.email}</p>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {row.outlet_nama || 'Semua outlet'} · bergabung{' '}
                      {formatTanggal(row.dibuat_pada.slice(0, 10))}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => bukaEdit(row)}
                    className="shrink-0 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold"
                  >
                    Ubah akses
                  </button>
                </div>

                {row.peran === 'pemilik' ? (
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-neutral-100 bg-neutral-50 px-3 py-2">
                    <div>
                      <p className="text-xs font-semibold text-neutral-800">
                        Pemilik ikut melayani
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        Tampil sebagai barber di kasir (lokal)
                      </p>
                    </div>
                    <Switch
                      checked={melayani}
                      onCheckedChange={(v) =>
                        setPemilikMelayani(row.id, Boolean(v))
                      }
                    />
                  </div>
                ) : null}

                {row.peran === 'barber' || profil ? (
                  <div className="mt-4 space-y-2 border-t border-neutral-100 pt-3 text-sm">
                    {profil ? (
                      <>
                        <p className="text-neutral-700">
                          Gaji pokok aktif:{' '}
                          <span className="font-semibold tabular-nums">
                            {gaji ? formatRupiah(gaji.gaji_pokok) : 'Belum diatur'}
                          </span>
                        </p>
                        {layananNama.length > 0 ? (
                          <p className="text-xs text-neutral-600">
                            Keahlian: {layananNama.join(', ')}
                          </p>
                        ) : (
                          <p className="text-xs text-neutral-500">
                            Keahlian layanan belum dipilih
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => bukaKeahlian(profil)}
                            className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium"
                          >
                            Keahlian layanan
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setGajiTarget(profil)
                              setGajiNominal(
                                gaji ? String(gaji.gaji_pokok) : '',
                              )
                              setGajiMulai(today)
                              setGajiError(null)
                            }}
                            className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium"
                          >
                            Gaji pokok
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-amber-800">
                        Akun barber belum punya profil barber di database.
                      </p>
                    )}
                  </div>
                ) : null}
              </article>
            )
          })}
        </div>
      )}

      <section className="mt-8 rounded-2xl border border-dashed border-neutral-300 bg-white/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900">
              Profil barber tanpa akun login
            </h3>
            <p className="text-xs text-neutral-500">
              Untuk barber yang belum diundang lewat email
            </p>
          </div>
          <button
            type="button"
            onClick={bukaBarberTambah}
            className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Tambah profil barber
          </button>
        </div>
        <ul className="mt-3 divide-y divide-neutral-100 text-sm">
          {data.barber
            .filter((b) => !b.pengguna_id)
            .map((b) => {
              const outlet = data.outlet.find((o) => o.id === b.outlet_id)
              return (
                <li key={b.id} className="flex justify-between gap-2 py-2">
                  <span>
                    {b.nama}{' '}
                    <span className="text-neutral-500">({outlet?.nama})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFormBarber({
                        id: b.id,
                        nama: b.nama,
                        kontak: b.kontak ?? '',
                        outlet_id: b.outlet_id,
                        tanggal_mulai: b.tanggal_mulai,
                        aktif: b.aktif,
                        gaji_pokok: '',
                      })
                      setBarberModal(true)
                    }}
                    className="text-xs font-medium text-neutral-800 underline"
                  >
                    Ubah
                  </button>
                </li>
              )
            })}
        </ul>
      </section>

      <Modal open={undangOpen} title="Undang karyawan" onClose={() => setUndangOpen(false)}>
        <form className="space-y-4" onSubmit={simpanUndang}>
          <p className="text-xs text-neutral-500">
            Buat akun langsung. Bagikan juga{' '}
            <button
              type="button"
              onClick={() => void salinLink()}
              className="inline-flex items-center gap-1 font-medium text-neutral-800 underline"
            >
              link pendaftaran <Copy className="size-3" />
            </button>
          </p>
          <label className="block text-sm font-medium">
            Nama
            <input
              required
              value={undang.nama}
              onChange={(e) => setUndang({ ...undang, nama: e.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm font-medium">
            Email
            <input
              type="email"
              required
              value={undang.email}
              onChange={(e) => setUndang({ ...undang, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm font-medium">
            Kata sandi sementara
            <input
              type="password"
              required
              minLength={6}
              value={undang.password}
              onChange={(e) => setUndang({ ...undang, password: e.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Peran
              <select
                value={undang.peran}
                onChange={(e) =>
                  setUndang({ ...undang, peran: e.target.value as Peran })
                }
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
              >
                <option value="barber">Barber</option>
                <option value="kasir">Kasir</option>
                <option value="pemilik">Pemilik</option>
              </select>
            </label>
            {undang.peran !== 'pemilik' ? (
              <label className="text-sm font-medium">
                Outlet
                <select
                  required
                  value={undang.outlet_id}
                  onChange={(e) =>
                    setUndang({ ...undang, outlet_id: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
                >
                  {data.outlet.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.nama}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>
          {undangError ? <Alert tone="error">{undangError}</Alert> : null}
          <hr className="border-neutral-200" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setUndangOpen(false)} className="rounded-lg border px-4 py-2 text-sm">
              Batal
            </button>
            <button
              type="submit"
              disabled={undangSaving}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {undangSaving ? 'Menyimpan…' : 'Buat akun'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={editPengguna !== null}
        title="Ubah akses"
        onClose={() => setEditPengguna(null)}
      >
        <form className="space-y-4" onSubmit={simpanEdit}>
          <label className="block text-sm font-medium">
            Nama
            <input
              required
              value={editNama}
              onChange={(e) => setEditNama(e.target.value)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium">
            Peran
            <select
              value={editPeran}
              onChange={(e) => setEditPeran(e.target.value as Peran)}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
            >
              <option value="pemilik">Pemilik</option>
              <option value="kasir">Kasir</option>
              <option value="barber">Barber</option>
            </select>
          </label>
          {editPeran !== 'pemilik' ? (
            <label className="text-sm font-medium">
              Outlet
              <select
                required
                value={editOutlet}
                onChange={(e) => setEditOutlet(e.target.value)}
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2"
              >
                {data.outlet.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nama}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2">
            <span className="text-sm font-medium">Akun aktif</span>
            <Switch checked={editAktif} onCheckedChange={(v) => setEditAktif(Boolean(v))} />
          </div>
          {editError ? <Alert tone="error">{editError}</Alert> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditPengguna(null)} className="rounded-lg border px-4 py-2 text-sm">
              Batal
            </button>
            <button
              type="submit"
              disabled={editSaving}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white"
            >
              {editSaving ? 'Menyimpan…' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={barberModal} title="Profil barber" onClose={() => setBarberModal(false)}>
        <form className="space-y-4" onSubmit={simpanBarber}>
          <label className="block text-sm font-medium">
            Nama
            <input
              required
              value={formBarber.nama}
              onChange={(e) => setFormBarber({ ...formBarber, nama: e.target.value })}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
          <label className="block text-sm font-medium">
            Kontak
            <input
              value={formBarber.kontak}
              onChange={(e) => setFormBarber({ ...formBarber, kontak: e.target.value })}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium">
            Outlet
            <select
              required
              value={formBarber.outlet_id}
              onChange={(e) =>
                setFormBarber({ ...formBarber, outlet_id: e.target.value })
              }
              className="mt-1 w-full rounded-lg border px-3 py-2"
            >
              {data.outlet.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nama}
                </option>
              ))}
            </select>
          </label>
          {!formBarber.id ? (
            <label className="text-sm font-medium">
              Gaji pokok awal
              <input
                inputMode="numeric"
                required
                value={formBarber.gaji_pokok}
                onChange={(e) =>
                  setFormBarber({ ...formBarber, gaji_pokok: e.target.value })
                }
                className="mt-1 w-full rounded-lg border px-3 py-2"
              />
            </label>
          ) : null}
          {barberError ? <Alert tone="error">{barberError}</Alert> : null}
          <button
            type="submit"
            disabled={barberSaving}
            className="w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-semibold text-white"
          >
            {barberSaving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </form>
      </Modal>

      <Modal
        open={keahlianTarget !== null}
        title={keahlianTarget ? `Keahlian — ${keahlianTarget.nama}` : 'Keahlian'}
        onClose={() => setKeahlianTarget(null)}
      >
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {data.layanan.map((l) => {
            const dipilih = keahlianIds.includes(l.id)
            return (
              <label
                key={l.id}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={dipilih}
                  onChange={() => {
                    setKeahlianIds((ids) =>
                      dipilih ? ids.filter((x) => x !== l.id) : [...ids, l.id],
                    )
                  }}
                />
                {l.nama}
              </label>
            )
          })}
        </div>
        <button
          type="button"
          onClick={simpanKeahlian}
          className="mt-4 w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-semibold text-white"
        >
          Simpan keahlian
        </button>
      </Modal>

      <Modal
        open={gajiTarget !== null}
        title={gajiTarget ? `Gaji pokok — ${gajiTarget.nama}` : 'Gaji pokok'}
        onClose={() => setGajiTarget(null)}
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!gajiTarget) return
            setGajiError(null)
            const nominal = toInt(gajiNominal)
            if (nominal === null || nominal < 0) {
              setGajiError('Gaji harus angka bulat.')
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
          }}
        >
          <label className="text-sm font-medium">
            Gaji pokok (Rp)
            <input
              inputMode="numeric"
              required
              value={gajiNominal}
              onChange={(e) => setGajiNominal(e.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium">
            Berlaku mulai
            <input
              type="date"
              required
              value={gajiMulai}
              onChange={(e) => setGajiMulai(e.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
          {gajiError ? <Alert tone="error">{gajiError}</Alert> : null}
          <button
            type="submit"
            disabled={gajiSaving}
            className="w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-semibold text-white"
          >
            {gajiSaving ? 'Menyimpan…' : 'Simpan gaji'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
