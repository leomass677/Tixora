import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request) {
  return NextResponse.json({
    error: 'Paystack webhooks are disabled in the current free-ticket demo.',
    status: 'disabled',
  }, { status: 410 })
  const raw = await request.text()
  const signature = request.headers.get('x-paystack-signature')
  const secret = process.env.PAYSTACK_SECRET_KEY

  if (!secret) return NextResponse.json({ error: 'Paystack secret is not configured' }, { status: 503 })

  const expected = crypto.createHmac('sha512', secret).update(raw).digest('hex')
  if (!signature || signature.length !== expected.length) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  const payload = JSON.parse(raw)
  if (payload.event === 'charge.success') {
    const data = payload.data || {}
    if (data.currency !== 'NGN') {
      return NextResponse.json({ error: 'Payment currency must be NGN' }, { status: 400 })
    }
    const supabase = createAdminClient()
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase is not configured' }, { status: 503 })
    }
    const eventKey = `charge.success:${payload.data?.id || data.reference || crypto.randomUUID()}`
    const { error } = await supabase.rpc('process_paid_order', {
      p_event_key: eventKey,
      p_payload: payload,
      p_reference: data.metadata?.orderId || data.metadata?.orderReference || data.reference,
      p_amount: Number(data.amount) / 100,
      p_currency: data.currency,
    })
    if (error) {
      return NextResponse.json({ error: 'Webhook processing failed', detail: error.message }, { status: 500 })
    }
  }
  return NextResponse.json({ received: true, event: payload.event }, { status: 200 })
}
