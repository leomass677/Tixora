import { NextResponse } from 'next/server'

export function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const supabaseSecret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  const paystackKey = process.env.PAYSTACK_SECRET_KEY
  const resendKey = process.env.RESEND_API_KEY
  return NextResponse.json({
    status: supabaseUrl && supabaseKey && supabaseSecret ? 'ok' : 'degraded',
    service: 'Tixora',
    integrations: {
      supabase: Boolean(supabaseUrl && supabaseKey),
      supabaseServer: Boolean(supabaseUrl && supabaseSecret),
      paystack: Boolean(paystackKey?.startsWith('sk_')),
      resend: Boolean(resendKey?.startsWith('re_')),
    },
  }, { status: supabaseUrl && supabaseKey && supabaseSecret ? 200 : 503 })
}
