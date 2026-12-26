import { NextResponse } from 'next/server'
import { sendEmail } from '@/lib/email'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request) {
  const body = await request.json().catch(() => null)
  const email = String(body?.email || '').trim().toLowerCase()
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ message: 'If an order exists for that email, ticket links will be sent.' })
  }
  let links = []
  const supabase = createAdminClient()
  if (supabase) {
    const { data } = await supabase.rpc('recover_free_tickets', { p_email: email })
    links = (data || []).map((item) => item.access_token).filter(Boolean)
  }
  const origin = new URL(request.url).origin
  const linkHtml = links.length
    ? links.map((accessToken) => `<p><a href="${origin}/ticket/${accessToken}">View private ticket</a></p>`).join('')
    : '<p>If your request matches an order, use the private ticket link previously sent to you.</p>'
  await sendEmail({
    to: email,
    subject: 'Tixora ticket recovery',
    html: linkHtml,
  }).catch(() => null)
  return NextResponse.json({ message: 'If an order exists for that email, ticket links will be sent.' })
}
