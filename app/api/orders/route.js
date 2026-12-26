import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request) {
  return NextResponse.json({
    error: 'Paid orders are disabled. Use the free ticket checkout.',
    mode: 'free',
  }, { status: 410 })
  const body = await request.json().catch(() => null)
  if (!body?.eventId || !body?.buyer?.email) {
    return NextResponse.json({ error: 'Event and buyer email are required' }, { status: 400 })
  }
  const supabase = createAdminClient()
  if (supabase && body.tierId) {
    const { data, error } = await supabase.rpc('create_checkout_order', {
      p_event_id: body.eventId,
      p_tier_id: body.tierId,
      p_quantity: Number(body.quantity || 1),
      p_buyer_name: String(body.buyer.name || 'Guest'),
      p_buyer_email: body.buyer.email,
      p_buyer_phone: String(body.buyer.phone || ''),
      p_buyer_gender: body.buyer.gender || null,
    })
    if (error) return NextResponse.json({ error: error.message }, { status: 409 })
    return NextResponse.json({ mode: 'configured', status: 'pending', order: data?.[0] })
  }
  if (!process.env.PAYSTACK_SECRET_KEY) {
    return NextResponse.json({
      mode: 'demo',
      reference: `TXR-DEMO-${Date.now()}`,
      status: 'pending',
    }, { status: 200 })
  }
  return NextResponse.json({ mode: 'configured', status: 'ready' })
}
