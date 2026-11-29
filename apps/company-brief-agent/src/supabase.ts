import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL?.trim()
const key = process.env.SUPABASE_ANON_KEY?.trim()

if (!url || !key) {
  throw new Error('Set SUPABASE_URL and SUPABASE_ANON_KEY before starting the agent.')
}

export const queryTimeoutMs = 10_000
export const supabase = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
})
