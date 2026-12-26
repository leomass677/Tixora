'use client'

import { useEffect, useState } from 'react'
import { use } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Minus, Plus, ShieldCheck, Share2, Flag, X } from 'lucide-react'
import Header from '@/components/Header'

export default function EventPage({ params }) {
  const { id } = use(params)
  const [databaseEvent, setDatabaseEvent] = useState(null)
  const [eventUnavailable, setEventUnavailable] = useState(false)
  const [loadingEvent, setLoadingEvent] = useState(true)
  useEffect(() => {
    async function loadDatabaseEvent() {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
        setEventUnavailable(true)
        setLoadingEvent(false)
        return
      }
      try {
        const { createClient } = await import('@/lib/supabase/client')
        const supabase = createClient()
        const { data } = await supabase
          .from('events')
          .select('id,slug,title,description,category,venue,city,banner_url,starts_at,ends_at,status,ticket_tiers(id,name,price,total_quantity,available_quantity)')
          .or(`id.eq.${id},slug.eq.${id}`)
          .eq('status', 'published')
          .maybeSingle()
        if (data) setDatabaseEvent({
          id: data.id,
          title: data.title,
          category: data.category,
          venue: [data.venue, data.city].filter(Boolean).join(', '),
          price: data.ticket_tiers?.[0]?.price || 0,
          image: data.banner_url || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85',
          description: data.description,
          date: data.starts_at ? new Date(data.starts_at).toLocaleDateString() : 'Date to be confirmed',
          time: data.starts_at ? new Date(data.starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Time to be confirmed',
          available: data.ticket_tiers?.[0]?.available_quantity ?? 0,
          tierId: data.ticket_tiers?.[0]?.id || '',
        })
        if (!data) setEventUnavailable(true)
        setLoadingEvent(false)
      } catch {
        setEventUnavailable(true)
        setLoadingEvent(false)
      }
    }
    loadDatabaseEvent()
  }, [id])
  const event = databaseEvent
  const [quantity, setQuantity] = useState(1)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('Event details look incorrect')
  const [reportEmail, setReportEmail] = useState('')
  const [reportMessage, setReportMessage] = useState('')
  const available = databaseEvent?.available ?? 0
  if (loadingEvent) {
    return (
      <>
        <Header />
        <main className="detail-page">
          <Link className="back-link" href="/events"><ArrowLeft size={17} /> Back to events</Link>
          <section className="dashboard-panel">
            <div className="panel-heading"><div><h1>Loading event...</h1><p>Please wait while event details are loaded.</p></div></div>
          </section>
        </main>
      </>
    )
  }
  if (eventUnavailable) {
    return (
      <>
        <Header />
        <main className="detail-page">
          <Link className="back-link" href="/events"><ArrowLeft size={17} /> Back to events</Link>
          <section className="dashboard-panel">
            <div className="panel-heading"><div><h1>Event unavailable</h1><p>This event is cancelled or no longer available for ticket booking.</p></div></div>
          </section>
        </main>
      </>
    )
  }
  async function submitReport(eventObject) {
    eventObject.preventDefault()
    const response = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: event.id, reason: reportReason, buyerEmail: reportEmail }),
    })
    const result = await response.json()
    if (response.ok) {
      try {
        const reports = JSON.parse(localStorage.getItem('tixora-reports') || '[]')
        localStorage.setItem('tixora-reports', JSON.stringify([...reports, { eventId: event.id, reason: reportReason, status: 'open', reference: result.reference, buyerEmail: reportEmail }]))
      } catch {}
      setReportMessage(`Report submitted. Reference: ${result.reference}`)
      setReportOpen(false)
    }
  }
  function shareEvent() {
    const url = window.location.href
    if (navigator.share) navigator.share({ title: event.title, url }).catch(() => {})
    else navigator.clipboard?.writeText(url)
  }
  return (
    <>
      <Header />
      <main className="detail-page">
        <Link className="back-link" href="/"><ArrowLeft size={17} /> Back to events</Link>
        <div className="detail-grid">
          <div>
            <div className="detail-hero"><img src={event.image} alt={event.title} /><span className="detail-date"><strong>12</strong><small>DEC</small></span></div>
            <div className="detail-content">
              <div className="event-meta">{event.category}<span className="verified" title="Email and phone verified · matching bank account · no open serious report · first event approved"><ShieldCheck size={14} /> Verified organizer</span></div>
              <h1>{event.title}</h1>
              <div className="detail-facts">
                <div><CalendarDays size={20} /><span><strong>Saturday, 12 December 2026</strong><small>6:00 PM – 11:00 PM</small></span></div>
                <div><MapPin size={20} /><span><strong>{event.venue}</strong><small>{event.category} event</small></span></div>
              </div>
              {reportMessage && <div className="action-toast">{reportMessage}</div>}
              <div className="event-actions">
                <button type="button" onClick={shareEvent}><Share2 size={15} /> Share event</button>
                <button type="button" onClick={() => setReportOpen(true)}><Flag size={15} /> Report event</button>
              </div>
              <section className="about-event"><h2>About this event</h2><p>{event.description || 'Discover this event and get ready for an unforgettable experience.'}</p></section>
              <section className="about-event"><h2>Ticket policy</h2><p>This demo is payment-free. Event tickets are valid for one person and are cancelled if the event is cancelled or the ticket is already checked in.</p></section>
            </div>
          </div>
          <aside className="ticket-panel">
            <h3>Select tickets</h3>
            <div className="tier active-tier"><div><strong>General Admission</strong><small>{available.toLocaleString()} tickets available</small></div><span>₦{event.price.toLocaleString()}</span></div>
            <div className="quantity-row"><span>Quantity</span><div><button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity"><Minus size={15} /></button><strong>{quantity}</strong><button type="button" onClick={() => setQuantity(Math.min(available || 1, quantity + 1))} aria-label="Increase quantity"><Plus size={15} /></button></div></div>
            <div className="price-summary"><span>{quantity} ticket{quantity > 1 ? 's' : ''}</span><strong>₦{(event.price * quantity).toLocaleString()}</strong></div>
            {available === 0 ? <button className="pay-button" disabled>Sold out</button> : <Link className="pay-button" href={`/checkout/${event.id}`}>Get tickets <ArrowRight size={18} /></Link>}
            <p className="safe-note"><ShieldCheck size={15} /> Secure checkout · Instant ticket delivery</p>
          </aside>
        </div>
      </main>
      {reportOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setReportOpen(false)}>
          <form className="modal-card" onSubmit={submitReport}>
            <div className="modal-heading"><h2>Report this event</h2><button type="button" onClick={() => setReportOpen(false)}><X size={18} /></button></div>
            <label>Reason<select value={reportReason} onChange={(e) => setReportReason(e.target.value)}><option>Event details look incorrect</option><option>Suspected scam or fraud</option><option>Event appears cancelled</option><option>Other concern</option></select></label>
            <label>Email for status updates (optional)<input type="email" value={reportEmail} onChange={(e) => setReportEmail(e.target.value)} placeholder="you@example.com" /></label>
            <button className="pay-button" type="submit">Submit report</button>
          </form>
        </div>
      )}
    </>
  )
}
