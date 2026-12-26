'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CalendarDays, MapPin, Search, Ticket } from 'lucide-react'
import Header from '@/components/Header'
import { RowSkeleton } from '@/components/Skeletons'

export default function EventsPage() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [createdEvents, setCreatedEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadEvents() {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
        setLoading(false)
        return
      }
      try {
        const { createClient } = await import('@/lib/supabase/client')
        const supabase = createClient()
        const { data } = await supabase
          .from('events')
          .select('id,title,category,venue,city,banner_url,starts_at,status, ticket_tiers(price)')
          .eq('status', 'published')
          .order('starts_at', { ascending: true })
        if (data) setCreatedEvents(data.map((event) => ({
            id: event.id,
            title: event.title,
            category: event.category,
            date: event.starts_at ? new Date(event.starts_at).toLocaleDateString() : 'Date to be confirmed',
            time: event.starts_at ? new Date(event.starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Time to be confirmed',
            venue: [event.venue, event.city].filter(Boolean).join(', '),
            price: event.ticket_tiers?.[0]?.price || 0,
            image: event.banner_url || 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85',
            status: event.status,
          })))
      } catch {}
      setLoading(false)
    }
    loadEvents()
  }, [])

  const allEvents = useMemo(() => {
    return createdEvents
  }, [createdEvents])

  const filteredEvents = allEvents.filter((event) => {
    const matchesCategory = category === 'All' || event.category === category
    const matchesQuery = `${event.title} ${event.venue} ${event.category}`
      .toLowerCase()
      .includes(query.toLowerCase())
    return matchesCategory && matchesQuery
  })

  const categories = ['All', ...new Set(allEvents.map((event) => event.category))]

  return (
    <>
      <Header />
      <main className="landing-section" id="all-events">
        <div className="landing-section-title">
          <span>Discover</span>
          <h1>All events</h1>
        </div>

        <div className="events-toolbar">
          <label className="events-search">
            <Search size={18} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search events, venues or categories"
            />
          </label>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>

        {loading ? (
          <RowSkeleton count={3} />
        ) : filteredEvents.length ? (
          <div className="landing-event-grid">
            {filteredEvents.map((event) => (
              <Link className="landing-event-card" href={`/events/${event.id}`} key={event.id}>
                <div className="landing-event-image">
                  <img src={event.image} alt="" />
                  <span>{event.category}</span>
                </div>
                <div className="landing-event-info">
                  <div>
                    <small>{event.date}</small>
                    <strong>{event.title}</strong>
                    <p><CalendarDays size={14} /> {event.time}</p>
                    <p><MapPin size={14} /> {event.venue}</p>
                  </div>
                  <p><Ticket size={14} /> From <b>{event.price ? `₦${event.price.toLocaleString()}` : 'Free'}</b></p>
                </div>
                <span className="events-open-link">View event <ArrowRight size={14} /></span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-buyers">
            <Ticket size={28} />
            <strong>No events found</strong>
            <span>Try another category or search phrase.</span>
          </div>
        )}
      </main>
    </>
  )
}
