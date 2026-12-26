import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

export const supabase = createClient<Database>(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true, // sesi bertahan di perangkat kasir (PRD Bab 14)
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  }
)
