import { useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { useAsyncData } from '../../lib/hooks/useAsyncData'
import { pesanError } from '../../lib/errors'
import { toInt } from '../../lib/format'
import type { Database } from '../../types/database'
import { PageHeader } from '../../components/ui/PageHeader'
import { Alert } from '../../components/ui/Alert'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'

type Setelan = Database['public']['Tables']['setelan']['Row']
type Outlet = Database['public']['Tables']['outlet']['Row']
type Peran = Database['public']['Enums']['peran_pengguna']
type PenggunaRow = {
  aktif: boolean
  dibuat_pada: string
  email: string
  id: string
  nama: string
  outlet_id: string
  outlet_nama: string
  peran: Peran
}

async function muatData() {
  const [setelanRes, penggunaRes, outletRes] = await Promise.all([
    supabase.from('setelan').select('*').eq('id', 1).single(),
    supabase.rpc('fn_daftar_pengguna'),
    supabase.from('outlet').select('*').order('nama', { ascending: true }),
  ])
  if (setelanRes.error) throw setelanRes.error
  if (penggunaRes.error) throw penggunaRes.error
  if (outletRes.error) throw outletRes.error
  return {
    setelan: setelanRes.data as Setelan,
    pengguna: (penggunaRes.data ?? []) as PenggunaRow[],
    outlet: (outletRes.data ?? []) as Outlet[],
  }
}

type UserForm = {
  id: string | null
  nama: string
  email: string
  password: string
  peran: Peran
  outlet_id: string
  aktif: boolean
}

const userFormKosong: UserForm = {
  id: null,
  nama: '',
  email: '',
  password: '',
  peran: 'kasir',
  outlet_id: '',
  aktif: true,
}

export function SetelanPage() {
  const { data, loading, error, reload } = useAsyncData(muatData, {
    setelan: null as Setelan | null,
    pengguna: [] as PenggunaRow[],
    outlet: [] as Outlet[],
  })

  const [userModalOpen, setUserModalOpen] = useState(false)
  const [userForm, setUserForm] = useState<UserForm>(userFormKosong)
  const [userError, setUserError] = useState<string | null>(null)
  const [userSaving, setUserSaving] = useState(false)

  function bukaTambahUser() {
    setUserForm({
      ...userFormKosong,
      outlet_id: data.outlet[0]?.id ?? '',
    })
    setUserError(null)
    setUserModalOpen(true)
  }

  function bukaUbahUser(row: PenggunaRow) {
    setUserForm({
      id: row.id,
      nama: row.nama,
      email: row.email,
      password: '',
      peran: row.peran,
      outlet_id: row.outlet_id ?? '',
      aktif: row.aktif,
    })
    setUserError(null)
    setUserModalOpen(true)
  }

  async function simpanUser(event: FormEvent) {
    event.preventDefault()
    setUserError(null)

    if (!userForm.nama.trim()) {
      setUserError('Nama wajib diisi.')
      return
    }
    if (userForm.peran !== 'pemilik' && !userForm.outlet_id) {
      setUserError('Kasir dan barber wajib terikat pada satu outlet.')
      return
    }

    setUserSaving(true)
    let err: unknown = null
    if (userForm.id) {
      const res = await supabase.rpc('fn_perbarui_pengguna', {
        p_id: userForm.id,
        p_nama: userForm.nama.trim(),
        p_peran: userForm.peran,
        p_outlet_id: userForm.outlet_id || undefined,
        p_aktif: userForm.aktif,
      })
      err = res.error
    } else {
      if (!userForm.email.trim()) {
        setUserSaving(false)
        setUserError('Email wajib diisi.')
        return
      }
      if (userForm.password.length < 6) {
        setUserSaving(false)
        setUserError('Kata sandi minimal 6 karakter.')
        return
      }
      const res = await supabase.rpc('fn_daftarkan_pengguna', {
        p_email: userForm.email.trim(),
        p_password: userForm.password,
        p_nama: userForm.nama.trim(),
        p_peran: userForm.peran,
        p_outlet_id: userForm.outlet_id || undefined,
      })
      err = res.error
    }
    setUserSaving(false)

    if (err) {
      setUserError(pesanError(err))
      return
    }
    setUserModalOpen(false)
    await reload()
  }

  return (
    <div className="pos-page w-full space-y-8">
      <PageHeader
        title="Setelan"
        description="Identitas usaha, pembulatan komisi, batas diskon kasir, dan akun pengguna."
      />

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading || !data.setelan ? (
        <p className="text-sm text-neutral-500">Memuat setelan…</p>
      ) : (
        <>
          <IdentitasForm
            key={data.setelan.diperbarui_pada}
            setelan={data.setelan}
            reload={reload}
          />

          <section className="rounded-xl border border-neutral-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-neutral-900">Akun pengguna</h2>
              <button
                type="button"
                onClick={bukaTambahUser}
                className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800"
              >
                Tambah pengguna
              </button>
            </div>
            {data.pengguna.length === 0 ? (
              <div className="mt-4">
                <EmptyState message="Belum ada pengguna." />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-lg border border-neutral-200">
                <table className="min-w-full text-left text-sm">
                  <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                    <tr>
                      <th className="px-4 py-3">Nama</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Peran</th>
                      <th className="px-4 py-3">Outlet</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {data.pengguna.map((row) => (
                      <tr key={row.id}>
                        <td className="px-4 py-3 font-medium text-neutral-900">
                          {row.nama}
                        </td>
                        <td className="px-4 py-3 text-neutral-600">{row.email}</td>
                        <td className="px-4 py-3 capitalize">{row.peran}</td>
                        <td className="px-4 py-3 text-neutral-600">
                          {row.outlet_nama ?? '—'}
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
                            onClick={() => bukaUbahUser(row)}
                            className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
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
          </section>
        </>
      )}

      <Modal
        open={userModalOpen}
        title={userForm.id ? 'Ubah pengguna' : 'Tambah pengguna'}
        onClose={() => setUserModalOpen(false)}
      >
        <form className="space-y-4" onSubmit={simpanUser}>
          <label className="block text-sm font-medium text-neutral-700">
            Nama
            <input
              required
              value={userForm.nama}
              onChange={(e) => setUserForm({ ...userForm, nama: e.target.value })}
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
            />
          </label>
          {userForm.id ? null : (
            <>
              <label className="block text-sm font-medium text-neutral-700">
                Email
                <input
                  type="email"
                  required
                  value={userForm.email}
                  onChange={(e) =>
                    setUserForm({ ...userForm, email: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
                />
              </label>
              <label className="block text-sm font-medium text-neutral-700">
                Kata sandi awal
                <input
                  type="password"
                  required
                  minLength={6}
                  value={userForm.password}
                  onChange={(e) =>
                    setUserForm({ ...userForm, password: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
                />
              </label>
            </>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-neutral-700">
              Peran
              <select
                value={userForm.peran}
                onChange={(e) =>
                  setUserForm({ ...userForm, peran: e.target.value as Peran })
                }
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
              >
                <option value="pemilik">Pemilik</option>
                <option value="kasir">Kasir</option>
                <option value="barber">Barber</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-neutral-700">
              Outlet penugasan
              <select
                value={userForm.outlet_id}
                onChange={(e) =>
                  setUserForm({ ...userForm, outlet_id: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
              >
                <option value="">Tidak terikat (pemilik)</option>
                {data.outlet.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nama}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input
              type="checkbox"
              checked={userForm.aktif}
              onChange={(e) => setUserForm({ ...userForm, aktif: e.target.checked })}
            />
            Aktif
          </label>
          {userError ? <Alert tone="error">{userError}</Alert> : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={userSaving}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {userSaving ? 'Menyimpan…' : 'Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function IdentitasForm({
  setelan,
  reload,
}: {
  setelan: Setelan
  reload: () => Promise<void>
}) {
  const [namaUsaha, setNamaUsaha] = useState(setelan.nama_usaha)
  const [pembulatan, setPembulatan] = useState(
    String(setelan.pembulatan_komisi),
  )
  const [batasDiskon, setBatasDiskon] = useState(
    setelan.batas_diskon_kasir === null
      ? ''
      : String(setelan.batas_diskon_kasir),
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function simpan(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!namaUsaha.trim()) {
      setError('Nama usaha wajib diisi.')
      return
    }
    const bulat = toInt(pembulatan)
    if (bulat === null || bulat <= 0) {
      setError('Pembulatan komisi harus angka bulat positif (mis. 100).')
      return
    }
    const batas = batasDiskon.trim() === '' ? null : toInt(batasDiskon)
    if (batasDiskon.trim() !== '' && (batas === null || batas < 0)) {
      setError('Batas diskon kasir harus angka bulat ≥ 0, atau kosong.')
      return
    }

    setSaving(true)
    const res = await supabase
      .from('setelan')
      .update({
        nama_usaha: namaUsaha.trim(),
        pembulatan_komisi: bulat,
        batas_diskon_kasir: batas,
      })
      .eq('id', 1)
    setSaving(false)
    if (res.error) {
      setError(pesanError(res.error))
      return
    }
    await reload()
  }

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-neutral-900">
        Identitas usaha &amp; pembulatan
      </h2>
      <form className="mt-4 grid gap-4 md:grid-cols-2" onSubmit={simpan}>
        <label className="block text-sm font-medium text-neutral-700 md:col-span-2">
          Nama usaha
          <input
            required
            value={namaUsaha}
            onChange={(e) => setNamaUsaha(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
          />
        </label>
        <label className="block text-sm font-medium text-neutral-700">
          Pembulatan komisi (Rp, kelipatan ke bawah)
          <input
            inputMode="numeric"
            required
            value={pembulatan}
            onChange={(e) => setPembulatan(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
          />
        </label>
        <label className="block text-sm font-medium text-neutral-700">
          Batas diskon kasir (Rp, kosong = tanpa batas)
          <input
            inputMode="numeric"
            value={batasDiskon}
            onChange={(e) => setBatasDiskon(e.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base"
          />
        </label>
        <p className="text-xs text-neutral-500 md:col-span-2">
          Zona waktu: {setelan.zona_waktu} (tidak dapat diubah dari aplikasi).
        </p>
        {error ? (
          <div className="md:col-span-2">
            <Alert tone="error">{error}</Alert>
          </div>
        ) : null}
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? 'Menyimpan…' : 'Simpan setelan'}
          </button>
        </div>
      </form>
    </section>
  )
}
