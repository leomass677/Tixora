import Header from '@/components/Header'
import Link from 'next/link'
import { ArrowRight, CalendarDays, Clock3 } from 'lucide-react'

export const metadata = {
  title: 'Tixora Journal',
  description: 'Event hosting tips, ticketing insights, and Tixora updates.',
}

const articles = [
  {
    slug: 'host-a-memorable-first-event',
    image: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85',
    category: 'Event hosting',
    date: '12 December 2026',
    readTime: '5 min read',
    title: 'How to host a memorable first event',
    excerpt: 'A practical guide to planning, promotion and creating a great guest experience.',
  },
  {
    slug: 'build-trust-before-tickets-open',
    image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=85',
    category: 'Trust',
    date: '18 December 2026',
    readTime: '4 min read',
    title: 'Build trust before ticket sales open',
    excerpt: 'Simple steps that help more people confidently buy from your event page.',
  },
  {
    slug: 'make-check-in-effortless',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=85',
    category: 'Operations',
    date: '26 December 2026',
    readTime: '6 min read',
    title: 'Make check-in effortless',
    excerpt: 'Tips for faster queues, better staff coordination and smoother event entry.',
  },
]

export default function JournalPage() {
  return (
    <>
      <Header />
      <main className="landing-section journal-page">
        <div className="landing-section-title">
          <span>Tixora journal</span>
          <h1>Ideas for better events</h1>
          <p>Practical stories and guidance for organizers, guests and scanner teams.</p>
        </div>

        <div className="journal-feature">
          <img src={articles[0].image} alt="" />
          <div>
            <span className="journal-category">{articles[0].category}</span>
            <h2>{articles[0].title}</h2>
            <p>{articles[0].excerpt}</p>
            <div className="journal-meta">
              <span><CalendarDays size={14} /> {articles[0].date}</span>
              <span><Clock3 size={14} /> {articles[0].readTime}</span>
            </div>
            <Link href="/dashboard/events/new" className="journal-read-link">
              Explore hosting <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        <div className="article-grid journal-grid">
          {articles.slice(1).map((article) => (
            <article key={article.slug}>
              <img src={article.image} alt="" />
              <div className="journal-card-body">
                <span className="journal-category">{article.category}</span>
                <h3>{article.title}</h3>
                <p>{article.excerpt}</p>
                <div className="journal-meta">
                  <span><CalendarDays size={13} /> {article.date}</span>
                  <span><Clock3 size={13} /> {article.readTime}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  )
}
