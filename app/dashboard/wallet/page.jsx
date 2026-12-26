'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, Landmark, Plus, Wallet, X } from 'lucide-react'
import DashboardSidebar from '@/components/DashboardSidebar'

const bankKey = 'tixora-bank-account'

export default function WalletPage() {
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [amount, setAmount] = useState('0')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [bank, setBank] = useState({ bank: '', account: '', name: '', changedAt: new Date(0).toISOString() })
  const [form, setForm] = useState({ bank: 'GTBank', account: '', name: '' })

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(bankKey) || 'null')
      if (saved) setBank(saved)
    } catch {}
  }, [])

  function saveAccount(event) {
    event.preventDefault()
    if (form.account.length < 10 || !form.name.trim()) {
      setMessage('Enter a valid 10-digit account number and account name.')
      return
    }
    const next = { ...form, account: form.account.slice(-4), changedAt: new Date().toISOString() }
    localStorage.setItem(bankKey, JSON.stringify(next))
    setBank(next)
    setAccountOpen(false)
    setMessage('Bank account changed. Withdrawals are held for 24 hours.')
  }

  function withdraw(event) {
    event.preventDefault()
    const value = Number(amount)
    if (!Number.isInteger(value) || value < 1000) {
      setMessage('Enter an amount of at least ₦1,000.')
      return
    }
    if (!/^\d{6}$/.test(code)) {
      setMessage('Enter the six-digit one-time code.')
      return
    }
    if (Date.now() - Date.parse(bank.changedAt) < 24 * 60 * 60 * 1000) {
      setMessage('Withdrawals are locked for 24 hours after bank details change.')
      return
    }
    setWithdrawOpen(false)
    setCode('')
    setMessage(`Withdrawal of ₦${value.toLocaleString()} is pending.`)
  }

  return (
    <div className="dashboard-shell">
      <DashboardSidebar active="wallet" />
      <main className="dashboard-main">
        <Link className="back-link" href="/dashboard"><ArrowLeft size={17} /> Dashboard</Link>
        <header className="dashboard-header"><div><span>Organizer wallet</span><h1>Wallet</h1></div><button className="create-button" onClick={() => { setMessage(''); setWithdrawOpen(true) }}><Landmark size={17} /> Withdraw</button></header>
        {message && <div className="action-toast"><Check size={16} />{message}</div>}
        <section className="kpi-grid"><div className="kpi-card"><span>Available balance</span><strong>₦0</strong></div><div className="kpi-card"><span>Pending balance</span><strong>₦0</strong></div><div className="kpi-card"><span>Next payout</span><strong>Not available</strong></div></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><h2>Bank account</h2><p>Withdrawal account</p></div><button onClick={() => { setMessage(''); setAccountOpen(true) }}><Plus size={15} /> {bank.account ? 'Change account' : 'Add account'}</button></div><div className="dashboard-event"><Landmark size={34} /><div><strong>{bank.account ? `${bank.bank} ···· ${bank.account}` : 'No bank account added'}</strong><span>{bank.name || 'Add your payout account'}</span></div><span className={`status ${bank.account ? '' : 'pending'}`}>{bank.account ? 'Added' : 'Not set'}</span></div></section>
      </main>
      {accountOpen && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setAccountOpen(false)}><form className="modal-card" onSubmit={saveAccount}><div className="modal-heading"><h2>Change bank account</h2><button type="button" onClick={() => setAccountOpen(false)}><X size={18} /></button></div><label>Bank<select value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })}><option>GTBank</option><option>Access Bank</option><option>Zenith Bank</option><option>First Bank</option><option>United Bank for Africa</option></select></label><label>Account number<input value={form.account} onChange={(e) => setForm({ ...form, account: e.target.value.replace(/\D/g, '').slice(0, 10) })} inputMode="numeric" placeholder="10-digit account number" /></label><label>Account name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name on account" /></label><button className="pay-button" type="submit">Save account</button></form></div>}
      {withdrawOpen && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setWithdrawOpen(false)}><form className="modal-card" onSubmit={withdraw}><div className="modal-heading"><h2>Request withdrawal</h2><button type="button" onClick={() => setWithdrawOpen(false)}><X size={18} /></button></div><label>Amount (₦)<input type="number" min="1000" value={amount} onChange={(e) => setAmount(e.target.value)} /></label><div className="hold-note">Payout requests are disabled while demo mode is active.</div><button className="pay-button" type="button" onClick={() => { setWithdrawOpen(false); setMessage('Payouts are disabled in demo mode.') }}>Close</button></form></div>}
    </div>
  )
}
