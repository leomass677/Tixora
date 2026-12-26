'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Header from '@/components/Header'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionReady, setSessionReady] = useState(false)

  useEffect(() => {
    let active = true
    async function checkSession() {
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()
      const { data } = await supabase.auth.getSession()
      if (active) setSessionReady(Boolean(data.session))
    }
    checkSession()
    return () => { active = false }
  }, [])

  async function submit(event) {
    event.preventDefault()
    setMessage('')
    if (password.length < 8) {
      setMessage('Password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      setMessage('Password updated successfully.')
      window.setTimeout(() => router.replace('/dashboard'), 800)
    } catch (error) {
      setMessage(error.message || 'Could not update password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Header />
      <main className="checkout-page">
        <div className="checkout-main">
          <h1>Choose a new password</h1>
          <form className="checkout-form" onSubmit={submit}>
            {!sessionReady && <p className="safe-note">Reset session missing or expired. Request a new reset link.</p>}
            <label>New password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete="new-password" /></label>
            <label>Confirm password<input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={8} autoComplete="new-password" /></label>
            {message && <p className="safe-note">{message}</p>}
            <button className="pay-button" type="submit" disabled={!sessionReady || loading}>{loading ? 'Updating...' : 'Update password'}</button>
          </form>
        </div>
      </main>
    </>
  )
}
