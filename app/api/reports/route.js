import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { createClient as createServerSupabase } from '@/lib/supabase/server'

export async function POST(request) {
  const body = await request.json().catch(() => null)
  if (!body?.eventId || !body?.reason) {
    return NextResponse.json({ error: 'Event and reason are required' }, { status: 400 })
  }
  const reference = `RPT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
    const supabase = await createServerSupabase()
    const { error } = await supabase.from('reports').insert({
      event_id: body.eventId,
      reason: String(body.reason).trim(),
      buyer_email: String(body.buyerEmail || '').trim() || null,
      reference,
      status: 'open',
    })
    if (error) {
      return NextResponse.json({ error: 'Could not submit report', detail: error.message }, { status: 400 })
    }
  }
  return NextResponse.json({ status: 'received', reference })
}
