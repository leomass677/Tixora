import { createClient } from '@supabase/supabase-js'
import { getSupabaseSecretKey, getSupabaseUrl } from '@/lib/supabase/env'
import { getSupabasePublishableKey } from '@/lib/supabase/env'

export function createAdminClient() {
  const url = getSupabaseUrl()
  const publishableKey = getSupabasePublishableKey()
  const secretKey = getSupabaseSecretKey()
  if (!url || !publishableKey || !secretKey) return null
  return createClient(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        apikey: secretKey,
        Authorization: `Bearer ${secretKey}`,
      },
    },
  })
}
