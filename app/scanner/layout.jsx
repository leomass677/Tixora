import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function ScannerLayout({ children }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile || !['organizer', 'scanner', 'admin'].includes(profile.role)) {
    redirect('/login')
  }
  return children
}
