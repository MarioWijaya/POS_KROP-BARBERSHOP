import { useCallback, useMemo } from 'react'
import { useAuth } from './useAuth'
import { useAsyncData } from '../lib/hooks/useAsyncData'
import { supabase } from '../lib/supabase'

export type OutletRingkas = {
  id: string
  nama: string
  jumlah_kursi: number
  aktif: boolean
}

const SELECT_OUTLET = 'id, nama, jumlah_kursi, aktif' as const

async function muatOutletById(id: string): Promise<OutletRingkas | null> {
  const { data, error } = await supabase
    .from('outlet')
    .select(SELECT_OUTLET)
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
}

/** Sama pola KasirPage: outlet aktif dulu; pemilik boleh lihat semua bila perlu. */
async function muatDaftarUntukPemilik(): Promise<OutletRingkas[]> {
  const aktif = await supabase
    .from('outlet')
    .select(SELECT_OUTLET)
    .eq('aktif', true)
    .order('nama')
  if (aktif.error) throw aktif.error
  if ((aktif.data?.length ?? 0) > 0) return aktif.data ?? []

  const semua = await supabase.from('outlet').select(SELECT_OUTLET).order('nama')
  if (semua.error) throw semua.error
  return semua.data ?? []
}

/**
 * Outlet konteks UI: dari akun (kasir/barber) atau cabang default untuk pemilik
 * tanpa outlet di profil — bukan dropdown (PRD / UI audit A1).
 */
export function useOutletEfektif() {
  const { outletId: outletAkun, isPemilik, peran } = useAuth()
  const isOwner = isPemilik || peran === 'pemilik'

  const loader = useCallback(async (): Promise<OutletRingkas[]> => {
    if (outletAkun) {
      const satu = await muatOutletById(outletAkun)
      return satu ? [satu] : []
    }
    if (!isOwner) return []
    return muatDaftarUntukPemilik()
  }, [outletAkun, isOwner])

  const { data: daftar, loading, error } = useAsyncData(loader, [] as OutletRingkas[])

  const outletId = useMemo(() => {
    if (outletAkun) return outletAkun
    if (isOwner && daftar.length > 0) {
      const aktif = daftar.find((o) => o.aktif)
      return (aktif ?? daftar[0]).id
    }
    return null
  }, [outletAkun, isOwner, daftar])

  const outlet = useMemo(
    () => daftar.find((o) => o.id === outletId) ?? null,
    [daftar, outletId],
  )

  const belumTerikat = !loading && !error && !outletId

  return {
    outletId,
    outlet,
    outletAkun,
    loading,
    error,
    belumTerikat,
    isPemilik: isOwner,
  }
}