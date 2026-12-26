import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { getSupabasePublishableKey, getSupabaseUrl } from '@/lib/supabase/env'

export async function proxy(request) {
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-tixora-pathname', request.nextUrl.pathname)
  let response = NextResponse.next({
    request: { headers: requestHeaders },
  })
  if (request.nextUrl.pathname === '/admin/login') {
    return response
  }
  const url = getSupabaseUrl()
  const key = getSupabasePublishableKey()

  if (!url || !key) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    loginUrl.searchParams.set('error', 'configuration')
    return NextResponse.redirect(loginUrl)
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value)
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    if (request.nextUrl.pathname.startsWith('/admin') && request.nextUrl.pathname !== '/admin/login') {
      const adminLoginUrl = request.nextUrl.clone()
      adminLoginUrl.pathname = '/admin/login'
      adminLoginUrl.searchParams.set('next', request.nextUrl.pathname)
      return NextResponse.redirect(adminLoginUrl)
    }
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    loginUrl.searchParams.set('next', request.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('suspended')
    .eq('id', user.id)
    .maybeSingle()

  if (profile?.suspended) {
    await supabase.auth.signOut()
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    loginUrl.searchParams.set('error', 'account_suspended')
    return NextResponse.redirect(loginUrl)
  }

  return response
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*', '/scanner/:path*'],
}
