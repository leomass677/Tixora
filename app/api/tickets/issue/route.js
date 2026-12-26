import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request) {
  const body = await request.json().catch(() => null)
  const eventId = String(body?.eventId || '').trim()
  const quantity = Number(body?.quantity || 1)
  const buyerName = String(body?.buyerName || '').trim()
  const buyerEmail = String(body?.buyerEmail || '').trim().toLowerCase()
  const buyerPhone = String(body?.buyerPhone || '').trim()
  const buyerGender = String(body?.buyerGender || '').trim() || null

  if (!eventId || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    return NextResponse.json({ error: 'Event and a valid quantity between 1 and 20 are required' }, { status: 400 })
  }
  if (!buyerName || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(buyerEmail)) {
    return NextResponse.json({ error: 'Buyer name and a valid email are required' }, { status: 400 })
  }

  const supabase = createAdminClient()
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase is not configured' }, { status: 503 })
  }

  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  let eventQuery = supabase
    .from('events')
    .select('id,status')
    .eq('status', 'published')

  eventQuery = uuidPattern.test(eventId)
    ? eventQuery.eq('id', eventId)
    : eventQuery.eq('slug', eventId)

  const { data: eventRow, error: eventError } = await eventQuery.maybeSingle()

  if (eventError) {
    return NextResponse.json({ error: 'Could not validate event', detail: eventError.message }, { status: 400 })
  }
  if (!eventRow) {
    return NextResponse.json({ error: 'Published event not found' }, { status: 404 })
  }

  const { data: tier, error: tierError } = await supabase
    .from('ticket_tiers')
    .select('id,price,available_quantity')
    .eq('event_id', eventRow.id)
    .eq('price', 0)
    .maybeSingle()

  if (tierError) {
    return NextResponse.json({ error: 'Could not validate ticket tier', detail: tierError.message }, { status: 400 })
  }
  if (!tier) {
    return NextResponse.json({ error: 'Free ticket tier not found' }, { status: 404 })
  }
  if (tier.available_quantity < quantity) {
    return NextResponse.json({ error: 'Not enough tickets available' }, { status: 409 })
  }

  const { data, error } = await supabase.rpc('issue_free_tickets', {
    p_event_id: eventRow.id,
    p_tier_id: tier.id,
    p_quantity: quantity,
    p_buyer_name: buyerName,
    p_buyer_email: buyerEmail,
    p_buyer_phone: buyerPhone,
    p_buyer_gender: buyerGender,
  })

  if (error) {
    return NextResponse.json({
      error: 'Could not issue ticket',
      detail: error.message,
    }, { status: 400 })
  }

  const issued = data?.[0]
  if (!issued?.access_token) {
    return NextResponse.json({ error: 'Ticket was not issued' }, { status: 500 })
  }

  return NextResponse.json({
    status: 'issued',
    orderId: issued.order_id,
    accessToken: issued.access_token,
    qrTokens: issued.qr_tokens || [],
  })
}
