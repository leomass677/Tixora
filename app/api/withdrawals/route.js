import { NextResponse } from 'next/server'

export async function POST(request) {
  return NextResponse.json({
    error: 'Payouts are disabled in the current free-ticket demo.',
    status: 'disabled',
  }, { status: 410 })
  const body = await request.json().catch(() => null)
  if (!body?.organizationId || !body?.amount || !body?.code) {
    return NextResponse.json({ error: 'Organization, amount and one-time code are required' }, { status: 400 })
  }
  if (!/^\d{6}$/.test(String(body.code))) {
    return NextResponse.json({ error: 'Enter a valid six-digit one-time code' }, { status: 400 })
  }
  const changedAt = body.bankChangedAt ? Date.parse(body.bankChangedAt) : NaN
  if (Number.isFinite(changedAt) && Date.now() - changedAt < 24 * 60 * 60 * 1000) {
    return NextResponse.json({ error: 'Bank account details are locked for 24 hours after a change' }, { status: 423 })
  }
  if (!Number.isInteger(Number(body.amount)) || Number(body.amount) < 1000) {
    return NextResponse.json({ error: 'Enter a valid withdrawal amount' }, { status: 400 })
  }
  return NextResponse.json({
    status: 'pending',
    message: 'Withdrawal request received and will be reviewed.',
  })
}
