import type { Session, User } from '@supabase/supabase-js'
import type { Database } from '../types/database'

export type Peran = Database['public']['Enums']['peran_pengguna']

export type AuthStatus = 'loading' | 'ready' | 'error'

export type AuthContextValue = {
  user: User | null
  session: Session | null
  peran: Peran | null
  outletId: string | null
  isPemilik: boolean
  status: AuthStatus
  error: string | null
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}
