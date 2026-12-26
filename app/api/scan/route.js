import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { createClient as createServerSupabase } from '@/lib/supabase/server'

export async function POST(request) {
  const body = await request.json().catch(() => null)
  if (!body?.eventId || !body?.qrToken) {
    return NextResponse.json({ error: 'Event and QR token are required' }, { status: 400 })
  }

  if (process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
    const supabase = await createServerSupabase()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

    const { data: assignment } = await supabase
      .from('event_staff')
      .select('event_id')
      .eq('event_id', body.eventId)
      .eq('profile_id', user.id)
      .maybeSingle()

    if (!assignment) return NextResponse.json({ error: 'Scanner is not assigned to this event' }, { status: 403 })

    const qrTokenHash = crypto.createHash('sha256').update(body.qrToken).digest('hex')
    const { data, error } = await supabase.rpc('check_in_ticket', {
      p_qr_token_hash: qrTokenHash,
      p_scanner_id: user.id,
      p_event_id: body.eventId,
    })
    if (error) return NextResponse.json({ error: 'Could not validate ticket' }, { status: 500 })

    const result = data?.[0]?.status || 'not_found'
    if (result === 'checked_in') return NextResponse.json({ status: 'valid', admitted: true, message: 'Valid ticket admitted' })
    if (result === 'wrong_event') return NextResponse.json({ status: 'wrong_event', admitted: false, message: 'Ticket is not valid for this event' }, { status: 404 })
    if (result === 'unauthorized') return NextResponse.json({ status: 'unauthorized', admitted: false, message: 'Scanner is not assigned to this event' }, { status: 403 })
    if (result === 'already_checked_in') return NextResponse.json({ status: 'already_checked_in', admitted: false, message: 'Ticket was already checked in' }, { status: 409 })
    return NextResponse.json({ status: 'not_found', admitted: false, message: 'Ticket not found' }, { status: 404 })
  }

  return NextResponse.json({
    status: 'unavailable',
    admitted: false,
    message: 'Scanner cannot validate tickets because the server connection is not configured.',
  }, { status: 503 })
}
