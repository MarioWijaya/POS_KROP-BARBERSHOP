import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { AuthContextValue, AuthStatus, Peran } from './types'

import { AuthContext } from './context'

async function fetchProfil(): Promise<{
  peran: Peran
  outletId: string | null
  isPemilik: boolean
}> {
  const [peranRes, outletRes, pemilikRes] = await Promise.all([
    supabase.rpc('fn_peran_saya'),
    supabase.rpc('fn_outlet_saya'),
    supabase.rpc('fn_is_pemilik'),
  ])

  if (peranRes.error) throw peranRes.error
  if (outletRes.error) throw outletRes.error
  if (pemilikRes.error) throw pemilikRes.error

  const outletRaw = outletRes.data
  const outletId =
    typeof outletRaw === 'string' && outletRaw.length > 0 ? outletRaw : null

  return {
    peran: peranRes.data,
    outletId,
    isPemilik: Boolean(pemilikRes.data),
  }
}

type Props = { children: ReactNode }

export function AuthProvider({ children }: Props) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [peran, setPeran] = useState<Peran | null>(null)
  const [outletId, setOutletId] = useState<string | null>(null)
  const [isPemilik, setIsPemilik] = useState(false)
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const profilSiapUntukUserId = useRef<string | null>(null)

  const clearProfil = useCallback(() => {
    setPeran(null)
    setOutletId(null)
    setIsPemilik(false)
  }, [])

  const loadProfil = useCallback(async () => {
    setError(null)
    try {
      const profil = await fetchProfil()
      setPeran(profil.peran)
      setOutletId(profil.outletId)
      setIsPemilik(profil.isPemilik)
      setStatus('ready')
    } catch (err) {
      profilSiapUntukUserId.current = null
      clearProfil()
      setStatus('error')
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat peran dari database.',
      )
    }
  }, [clearProfil])

  const applySession = useCallback(
    async (next: Session | null) => {
      setSession(next)
      setUser(next?.user ?? null)
      if (!next) {
        profilSiapUntukUserId.current = null
        clearProfil()
        setStatus('ready')
        setError(null)
        return
      }
      const userId = next.user.id
      if (profilSiapUntukUserId.current === userId) {
        setStatus('ready')
        return
      }
      setStatus('loading')
      await loadProfil()
      profilSiapUntukUserId.current = userId
    },
    [clearProfil, loadProfil],
  )

  useEffect(() => {
    let mounted = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        if (nextSession) {
          setSession(nextSession)
          setUser(nextSession.user)
        }
        return
      }
      const userId = nextSession?.user?.id
      if (
        userId &&
        profilSiapUntukUserId.current === userId &&
        (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')
      ) {
        setSession(nextSession)
        setUser(nextSession.user)
        setStatus('ready')
        return
      }
      void applySession(nextSession)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [applySession])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      peran,
      outletId,
      isPemilik,
      status,
      error,
      signOut,
      refreshProfile: loadProfil,
    }),
    [
      user,
      session,
      peran,
      outletId,
      isPemilik,
      status,
      error,
      signOut,
      loadProfil,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
