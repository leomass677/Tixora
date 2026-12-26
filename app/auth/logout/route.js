import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request) {
  const supabase = await createClient()
  await supabase.auth.signOut()
  const response = NextResponse.json({ ok: true })
  response.headers.set('Cache-Control', 'no-store')
  return response
}
