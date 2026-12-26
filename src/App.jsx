import { useMemo, useState } from "react";
import { Link, Route, Routes, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Download,
  Heart,
  MapPin,
  Menu,
  Search,
  Share2,
  Ticket,
  Users,
  Wallet,
  LayoutDashboard,
  Plus,
  Settings,
  Bell,
  TrendingUp,
  ShieldCheck,
  QrCode,
  CircleCheck,
  X,
  UserRound,
} from "lucide-react";

const events = [
  {
    id: 1,
    title: "Afro Nation Lagos",
    category: "Music",
    date: "SAT, 12 DEC",
    time: "6:00 PM",
    venue: "Eko Atlantic, Lagos",
    price: 18500,
    image:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=85",
    badge: true,
  },
  {
    id: 2,
    title: "The Lagos Fashion Week",
    category: "Fashion",
    date: "FRI, 18 DEC",
    time: "2:00 PM",
    venue: "Federal Palace, Lagos",
    price: 12000,
    image:
      "https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=900&q=85",
    badge: true,
  },
  {
    id: 3,
    title: "Tech Stars Conference",
    category: "Tech",
    date: "SAT, 19 DEC",
    time: "9:00 AM",
    venue: "Landmark Centre, Lagos",
    price: 8000,
    image:
      "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=85",
    badge: true,
  },
  {
    id: 4,
    title: "Abuja Food & Wine Fest",
    category: "Food",
    date: "SUN, 20 DEC",
    time: "12:00 PM",
    venue: "The Dome, Abuja",
    price: 6500,
    image:
      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=85",
    badge: false,
  },
  {
    id: 5,
    title: "Designers Meet Lagos",
    category: "Business",
    date: "THU, 24 DEC",
    time: "10:00 AM",
    venue: "Lekki Coliseum, Lagos",
    price: 5000,
    image:
      "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=900&q=85",
    badge: true,
  },
  {
    id: 6,
    title: "Palm Wine & Rhythm",
    category: "Music",
    date: "SAT, 26 DEC",
    time: "7:00 PM",
    venue: "Hard Rock Cafe, Lagos",
    price: 9500,
    image:
      "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=900&q=85",
    badge: false,
  },
];

function Logo({ light = false }) {
  return (
    <Link
      className={`logo ${light ? "logo-light" : ""}`}
      to="/"
      aria-label="Tixora home"
    >
      <span className="logo-mark">
        <Ticket size={17} strokeWidth={2.4} />
      </span>
      <span>Tixora</span>
    </Link>
  );
}

function Header({ dark = false }) {
  const [open, setOpen] = useState(false);
  return (
    <header className={`header ${dark ? "header-dark" : ""}`}>
      <div className="nav-wrap">
        <Logo light={dark} />
        <nav className={open ? "nav-open" : ""}>
          <Link to="/">Discover</Link>
          <Link to="/dashboard">For organizers</Link>
          <Link to="/ticket">My tickets</Link>
        </nav>
        <div className="nav-actions">
          <button className="icon-button" aria-label="Search">
            <Search size={20} />
          </button>
          <Link className="login-link" to="/dashboard">
            Log in
          </Link>
          <Link className="nav-cta" to="/dashboard">
            Create event
          </Link>
          <button
            className="menu-button"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            <Menu size={22} />
          </button>
        </div>
      </div>
    </header>
  );
}

function Verified() {
  return (
    <span className="verified" title="Verified organizer">
      <ShieldCheck size={14} fill="currentColor" /> Verified
    </span>
  );
}

function Home() {
  const [category, setCategory] = useState("All");
  const filtered = useMemo(
    () =>
      category === "All"
        ? events
        : events.filter((e) => e.category === category),
    [category],
  );
  return (
    <>
      <Header />
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <span className="eyebrow">Lagos, Nigeria</span>
            <h1>
              Find your next
              <br />
              <em>unforgettable</em> moment.
            </h1>
            <p>
              Discover concerts, conferences, festivals and experiences
              happening around you.
            </p>
          </div>
          <div className="hero-art">
            <div className="hero-photo" />
            <div className="hero-tile">
              <span className="live-dot" /> LIVE IN LAGOS
              <strong>24K+</strong>
              <small>people are going out this week</small>
            </div>
          </div>
        </section>

        <section className="search-panel">
          <div className="search-field">
            <Search size={18} />
            <input placeholder="Search events" />
          </div>
          <button className="search-field">
            <MapPin size={18} />
            <span>Lagos</span>
            <ChevronDown size={16} />
          </button>
          <button className="search-field">
            <CalendarDays size={18} />
            <span>Any date</span>
            <ChevronDown size={16} />
          </button>
          <button className="search-submit">
            Explore events <ArrowRight size={17} />
          </button>
        </section>

        <section className="events-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Discover</span>
              <h2>What’s happening</h2>
            </div>
            <Link className="text-link" to="/events/1">
              View all <ArrowRight size={16} />
            </Link>
          </div>
          <div className="category-row">
            {["All", "Music", "Tech", "Fashion", "Food", "Business"].map(
              (item) => (
                <button
                  key={item}
                  className={category === item ? "active" : ""}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ),
            )}
          </div>
          <div className="event-grid">
            {filtered.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>

        <section className="host-banner">
          <div>
            <span className="eyebrow light">For event organizers</span>
            <h2>
              Turn your next idea
              <br />
              into a sold-out event.
            </h2>
          </div>
          <Link to="/dashboard">
            Start hosting <ArrowRight size={17} />
          </Link>
        </section>
      </main>
    </>
  );
}

function EventCard({ event }) {
  const [liked, setLiked] = useState(false);
  return (
    <article className="event-card">
      <Link className="event-image" to={`/events/${event.id}`}>
        <img src={event.image} alt="" />
        <span className="date-chip">
          <strong>{event.date.split(" ")[1]}</strong>
          <small>{event.date.split(" ")[0]}</small>
        </span>
        <button
          className={`heart-button ${liked ? "liked" : ""}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setLiked(!liked);
          }}
          aria-label="Save event"
        >
          <Heart size={18} fill={liked ? "currentColor" : "none"} />
        </button>
      </Link>
      <div className="event-card-body">
        <div className="event-meta">
          {event.category}
          {event.badge && <Verified />}
        </div>
        <Link className="event-title" to={`/events/${event.id}`}>
          {event.title}
        </Link>
        <div className="event-info">
          <CalendarDays size={15} /> {event.date} · {event.time}
        </div>
        <div className="event-info">
          <MapPin size={15} /> {event.venue}
        </div>
        <div className="event-card-footer">
          <span>
            From <strong>₦{event.price.toLocaleString()}</strong>
          </span>
          <Link to={`/checkout/${event.id}`}>
            Get tickets <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}

function EventDetail() {
  const { id } = useParams();
  const event = events.find((e) => e.id === Number(id)) || events[0];
  const [qty, setQty] = useState(1);
  const navigate = useNavigate();
  return (
    <>
      <Header />
      <main className="detail-page">
        <Link className="back-link" to="/">
          <ArrowLeft size={17} /> Back to events
        </Link>
        <div className="detail-grid">
          <div>
            <div className="detail-hero">
              <img src={event.image} alt={event.title} />
              <span className="detail-date">
                <strong>12</strong>
                <small>DEC</small>
              </span>
            </div>
            <div className="detail-content">
              <div className="event-meta">
                MUSIC <Verified />
              </div>
              <h1>{event.title}</h1>
              <div className="detail-facts">
                <div>
                  <CalendarDays size={20} />
                  <span>
                    <strong>Saturday, 12 December 2026</strong>
                    <small>6:00 PM – 11:00 PM</small>
                  </span>
                </div>
                <div>
                  <MapPin size={20} />
                  <span>
                    <strong>Eko Atlantic</strong>
                    <small>Lagos, Nigeria</small>
                  </span>
                </div>
              </div>
              <section className="about-event">
                <h2>About this event</h2>
                <p>
                  Get ready for a spectacular night of music, culture and
                  unforgettable performances. Afro Nation brings together the
                  biggest names in Afrobeats, amapiano and global African music
                  for one extraordinary celebration.
                </p>
              </section>
            </div>
          </div>
          <aside className="ticket-panel">
            <h3>Select tickets</h3>
            <div className="tier active-tier">
              <div>
                <strong>General Admission</strong>
                <small>Entry to the main festival area</small>
              </div>
              <span>₦18,500</span>
            </div>
            <div className="tier">
              <div>
                <strong>VIP Access</strong>
                <small>Priority entry + VIP lounge</small>
              </div>
              <span>₦45,000</span>
            </div>
            <div className="quantity-row">
              <span>Quantity</span>
              <div>
                <button onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
                <strong>{qty}</strong>
                <button onClick={() => setQty(Math.min(6, qty + 1))}>+</button>
              </div>
            </div>
            <div className="price-summary">
              <span>₦18,500 × {qty}</span>
              <strong>₦{(18500 * qty).toLocaleString()}</strong>
            </div>
            <button
              className="pay-button"
              onClick={() => navigate(`/checkout/${event.id}`)}
            >
              Get tickets <ArrowRight size={18} />
            </button>
            <p className="safe-note">
              <ShieldCheck size={15} /> Secure checkout · Instant ticket
              delivery
            </p>
          </aside>
        </div>
      </main>
    </>
  );
}

function Checkout() {
  const { id } = useParams();
  const event = events.find((e) => e.id === Number(id)) || events[0];
  const [paid, setPaid] = useState(false);
  if (paid)
    return (
      <>
        <Header />
        <main className="success-page">
          <div className="success-card">
            <div className="success-icon">
              <Check size={32} />
            </div>
            <span className="eyebrow">Payment successful</span>
            <h1>
              You’re going to
              <br />
              {event.title}!
            </h1>
            <p>Your tickets have been sent to your email.</p>
            <Link className="pay-button" to="/ticket">
              View my ticket <ArrowRight size={18} />
            </Link>
          </div>
        </main>
      </>
    );
  return (
    <>
      <Header />
      <main className="checkout-page">
        <div className="checkout-main">
          <Link className="back-link" to={`/events/${event.id}`}>
            <ArrowLeft size={17} /> Back
          </Link>
          <h1>Checkout</h1>
          <div className="checkout-form">
            <h2>Your information</h2>
            <label>
              Full name
              <input placeholder="Enter your full name" />
            </label>
            <label>
              Email address
              <input type="email" placeholder="you@example.com" />
            </label>
            <label>
              Phone number
              <div className="phone-input">
                <span>+234</span>
                <input placeholder="801 234 5678" />
              </div>
            </label>
          </div>
        </div>
        <aside className="order-summary">
          <h3>Order summary</h3>
          <div className="summary-event">
            <img src={event.image} alt="" />
            <div>
              <strong>{event.title}</strong>
              <span>12 Dec · 6:00 PM</span>
            </div>
          </div>
          <div className="summary-line">
            <span>1 × General Admission</span>
            <strong>₦18,500</strong>
          </div>
          <div className="summary-line">
            <span>Service fee</span>
            <strong>₦1,250</strong>
          </div>
          <div className="summary-total">
            <span>Total</span>
            <strong>₦19,750</strong>
          </div>
          <button className="pay-button" onClick={() => setPaid(true)}>
            Pay ₦19,750 <ArrowRight size={18} />
          </button>
          <p className="secure-lock">
            <ShieldCheck size={15} /> Payments secured by Paystack
          </p>
        </aside>
      </main>
    </>
  );
}

function TicketPage() {
  return (
    <>
      <Header />
      <main className="ticket-page">
        <h1>My tickets</h1>
        <div className="ticket-card">
          <div className="ticket-card-main">
            <span className="eyebrow">Admit 1</span>
            <h2>Afro Nation Lagos</h2>
            <div className="ticket-details">
              <span>
                <CalendarDays size={16} /> Sat, 12 Dec 2026
              </span>
              <span>
                <MapPin size={16} /> Eko Atlantic
              </span>
            </div>
            <div className="ticket-holder">
              <small>TICKET HOLDER</small>
              <strong>Timi Adeyemi</strong>
            </div>
          </div>
          <div className="ticket-qr">
            <div className="qr-placeholder">
              <QrCode size={130} strokeWidth={1.2} />
            </div>
            <span>TIXR-8429-17</span>
          </div>
        </div>
      </main>
    </>
  );
}

function Dashboard() {
  const [active, setActive] = useState("Overview");
  const menu = [
    ["Overview", LayoutDashboard],
    ["My events", CalendarDays],
    ["Wallet", Wallet],
    ["Team", Users],
    ["Settings", Settings],
  ];
  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <Logo />
        <nav>
          {menu.map(([label, Icon]) => (
            <button
              key={label}
              className={active === label ? "active" : ""}
              onClick={() => setActive(label)}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-profile">
          <div className="avatar">TA</div>
          <span>
            <strong>Timi Adeyemi</strong>
            <small>Organizer</small>
          </span>
          <ChevronDown size={16} />
        </div>
      </aside>
      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span>Good morning,</span>
            <h1>Timi Adeyemi</h1>
          </div>
          <div>
            <button className="icon-button">
              <Bell size={19} />
            </button>
            <button className="create-button">
              <Plus size={17} /> Create event
            </button>
          </div>
        </header>
        <section className="kpi-grid">
          <div className="kpi-card">
            <span>Available balance</span>
            <strong>₦842,500</strong>
            <small className="positive">
              <TrendingUp size={13} /> 12.5% this month
            </small>
          </div>
          <div className="kpi-card">
            <span>Tickets sold</span>
            <strong>2,847</strong>
            <small>
              <Users size={13} /> Across 4 events
            </small>
          </div>
          <div className="kpi-card">
            <span>Gross revenue</span>
            <strong>₦2.4M</strong>
            <small>₦120,000 this week</small>
          </div>
        </section>
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Sales overview</h2>
              <p>Ticket sales across all events</p>
            </div>
            <button>
              Last 30 days <ChevronDown size={15} />
            </button>
          </div>
          <div className="chart">
            <div className="chart-y">
              <span>₦300k</span>
              <span>₦200k</span>
              <span>₦100k</span>
              <span>₦0</span>
            </div>
            <div className="chart-area">
              <div className="chart-bars">
                {[42, 58, 50, 74, 68, 92, 84, 96, 78, 88, 72, 98].map(
                  (h, i) => (
                    <i key={i} style={{ height: `${h}%` }} />
                  ),
                )}
              </div>
              <div className="chart-x">
                <span>Dec 1</span>
                <span>Dec 8</span>
                <span>Dec 15</span>
                <span>Dec 22</span>
                <span>Dec 30</span>
              </div>
            </div>
          </div>
        </section>
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Upcoming events</h2>
            </div>
            <button className="text-button">
              View all <ArrowRight size={15} />
            </button>
          </div>
          {events.slice(0, 3).map((event, i) => (
            <div className="dashboard-event" key={event.id}>
              <img src={event.image} alt="" />
              <div>
                <strong>{event.title}</strong>
                <span>
                  {event.date} · {event.venue}
                </span>
              </div>
              <span className={`status ${i === 1 ? "pending" : ""}`}>
                {i === 1 ? "Pending review" : "Published"}
              </span>
              <strong>{i === 2 ? "320" : i === 1 ? "84" : "1,248"} sold</strong>
              <button>
                <ArrowRight size={16} />
              </button>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/events/:id" element={<EventDetail />} />
      <Route path="/checkout/:id" element={<Checkout />} />
      <Route path="/ticket" element={<TicketPage />} />
      <Route path="/dashboard" element={<Dashboard />} />
    </Routes>
  );
}
