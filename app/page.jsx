"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  HeartHandshake,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Ticket,
  Users,
  WalletCards,
  X,
  Music2,
  MonitorCog,
  Plane,
  Utensils,
  Palette,
  Dumbbell,
  LayoutDashboard,
  BookOpen,
  Settings,
  CreditCard,
  LogOut,
  UserRound,
} from "lucide-react";

const features = [
  {
    icon: HeartHandshake,
    title: "Verified organizers",
    text: "Every host is reviewed and clearly identified before tickets go live.",
  },
  {
    icon: WalletCards,
    title: "Clear ticket access",
    text: "Get a free demo ticket and keep every QR ticket in one private link.",
  },
  {
    icon: ShieldCheck,
    title: "Secure ticket access",
    text: "Unique QR tickets make entry fast and prevent duplicate use.",
  },
  {
    icon: Users,
    title: "Support from booking to entry",
    text: "Access your ticket, recover lost links and get help whenever you need.",
  },
];

const articles = [
  {
    image:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=700&q=85",
    title: "How to host a memorable first event",
    text: "A practical guide to planning, promotion and creating a great guest experience.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=700&q=85",
    title: "Build trust before ticket sales open",
    text: "Simple steps that help more people confidently buy from your event page.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=700&q=85",
    title: "Make check-in effortless",
    text: "Tips for faster queues, better staff coordination and smoother event entry.",
  },
];

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState("All");
  const [city, setCity] = useState("Lagos");
  const [searchDate, setSearchDate] = useState("");
  const [searchMessage, setSearchMessage] = useState("");
  const [databaseEvents, setDatabaseEvents] = useState([]);
  const [signedIn, setSignedIn] = useState(false);
  const [profileRole, setProfileRole] = useState("");
  const [profileName, setProfileName] = useState("");
  const pathname = usePathname();
  const isDiscover = pathname === "/";
  const isEvents = pathname.startsWith("/events");
  const isJournal = pathname.startsWith("/journal");
  useEffect(() => {
    async function loadEvents() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data } = await supabase
          .from("events")
          .select(
            "id,slug,title,category,venue,city,banner_url,starts_at,status,ticket_tiers(price,available_quantity)",
          )
          .eq("status", "published")
          .order("starts_at", { ascending: true });
        setDatabaseEvents(
          (data || []).map((event) => ({
            id: event.slug || event.id,
            title: event.title,
            category: event.category,
            date: event.starts_at
              ? new Date(event.starts_at).toLocaleDateString()
              : "Date to be confirmed",
            venue: [event.venue, event.city].filter(Boolean).join(", "),
            price: event.ticket_tiers?.[0]?.price || 0,
            image:
              event.banner_url ||
              "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85",
          })),
        );
      } catch {
        setDatabaseEvents([]);
      }
    }
    loadEvents();
    async function checkSession() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data } = await supabase.auth.getSession();
        setSignedIn(Boolean(data.session));
        if (data.session) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", data.session.user.id)
            .maybeSingle();
          setProfileRole(profile?.role || "");
          setProfileName(profile?.full_name || data.session.user.email?.split("@")[0] || "User");
        }
      } catch {
        setSignedIn(false);
      }
    }
    checkSession();
  }, []);
  const allEvents = databaseEvents;
  const displayed = allEvents
    .filter((event) => category === "All" || event.category === category)
    .filter(
      (event) => city === "All" || !event.venue || event.venue.includes(city),
    )
    .slice(0, 3);

  async function logout() {
    await fetch("/auth/logout", { method: "POST", cache: "no-store" }).catch(() => {});
    const { createClient } = await import("@/lib/supabase/client");
    await createClient().auth.signOut().catch(() => {});
    setMenuOpen(false);
    window.location.assign("/login");
  }

  return (
    <main className="landing">
      <header className="landing-nav">
        <Link className="landing-logo" href="/">
          Tixora
        </Link>
        <nav
          className={menuOpen ? "landing-nav-links open" : "landing-nav-links"}
        >
          <Link className={isDiscover ? "active" : ""} href="/">Discover</Link>
          <Link className={isEvents ? "active" : ""} href="/events">Events</Link>
          {signedIn && (
            <Link href={profileRole === "admin" ? "/admin" : "/dashboard"}>
              Dashboard
            </Link>
          )}
          <Link className={isJournal ? "active" : ""} href="/journal">Journal</Link>
        </nav>
        <div className="landing-nav-actions">
          {signedIn ? (
            <Link
              className="landing-outline"
              href={profileRole === "admin" ? "/admin" : "/dashboard"}
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link className="landing-outline" href="/signup">
                Sign up
              </Link>
            </>
          )}
        </div>
        <button
          className="landing-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </header>

      {menuOpen && (
        <div className="mobile-menu-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setMenuOpen(false)}>
          <aside className="mobile-profile-menu" aria-label="Mobile menu">
            <div className="mobile-profile-header">
              <Link className="mobile-menu-logo" href="/" onClick={() => setMenuOpen(false)}>Tixora</Link>
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={20} /></button>
              <div className="mobile-profile-avatar"><UserRound size={22} /></div>
              <strong>{profileName || "Guest"}</strong>
              <small>{signedIn ? "Welcome back." : "Explore Tixora."}</small>
            </div>
            <nav className="mobile-menu-links">
              <span>General</span>
              <Link className={isDiscover ? "active" : ""} href="/" onClick={() => setMenuOpen(false)}><LayoutDashboard size={17} />Discover</Link>
              <Link className={isEvents ? "active" : ""} href="/events" onClick={() => setMenuOpen(false)}><CalendarDays size={17} />Events</Link>
              <Link className={isJournal ? "active" : ""} href="/journal" onClick={() => setMenuOpen(false)}><BookOpen size={17} />Journal</Link>
              {signedIn && <Link href={profileRole === "admin" ? "/admin" : "/dashboard"} onClick={() => setMenuOpen(false)}><LayoutDashboard size={17} />Dashboard</Link>}
              {signedIn && (
                <>
                  <span>Profile</span>
                  <Link href="/dashboard/settings" onClick={() => setMenuOpen(false)}><Settings size={17} />Settings</Link>
                  <Link href="/dashboard/wallet" onClick={() => setMenuOpen(false)}><CreditCard size={17} />Wallet</Link>
                  <button type="button" onClick={logout}><LogOut size={17} />Log out</button>
                </>
              )}
              {!signedIn && (
                <>
                  <span>Account</span>
                  <Link href="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
                  <Link href="/signup" onClick={() => setMenuOpen(false)}>Create account</Link>
                </>
              )}
            </nav>
          </aside>
        </div>
      )}

      <section className="landing-hero">
        <div className="hero-landscape" />
        <div className="landing-hero-copy">
          <h1>
            <span>One place for every</span>
            <span>moment you do not want to miss</span>
          </h1>
          <p>
            Discover trusted events, book in minutes and keep every ticket in
            one place.
          </p>
          <Link className="dark-pill" href="#popular">
            Explore events <ArrowRight size={14} />
          </Link>
        </div>

        <div className="landing-category-bar">
          {[
            ["All", Ticket],
            ["Music", Music2],
            ["Tech", MonitorCog],
            ["Trips", Plane],
            ["Food", Utensils],
            ["Art", Palette],
            ["Sports", Dumbbell],
          ].map(([name, Icon]) => (
            <button
              key={name}
              className={category === name ? "active" : ""}
              onClick={() => setCategory(name)}
              aria-label={name}
            >
              <Icon size={18} />
            </button>
          ))}
        </div>

        <div className="landing-booking">
          <div className="booking-heading">
            <span className="booking-icon">
              <Ticket size={17} />
            </span>
            <div>
              <strong>Find an event</strong>
              <small>Search upcoming experiences</small>
            </div>
          </div>
          <div className="booking-tabs">
            <button className="active">Events</button>
            <button>VIP</button>
          </div>
          <div className="booking-fields">
            <label>
              Where
              <select value={city} onChange={(e) => setCity(e.target.value)}>
                <option>Lagos</option>
                <option>Abuja</option>
                <option>Port Harcourt</option>
              </select>
            </label>
            <label>
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option>All</option>
                <option>Music</option>
                <option>Tech</option>
                <option>Fashion</option>
                <option>Food</option>
                <option>Business</option>
              </select>
            </label>
            <label>
              When
              <input
                type="date"
                value={searchDate}
                onChange={(e) => setSearchDate(e.target.value)}
              />
            </label>
            <button
              aria-label="Search events"
              type="button"
              onClick={() => {
                setCategory(category || "All");
                setSearchMessage(
                  `Showing ${category === "All" ? "all categories" : category} in ${city}${searchDate ? ` for ${searchDate}` : ""}`,
                );
                document
                  .getElementById("popular")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              <Search size={18} />
            </button>
          </div>
        </div>
      </section>

      <section className="landing-section why-section">
        <div className="landing-section-title">
          <span>Why Tixora</span>
          <h2>Why choose this platform</h2>
        </div>
        <div className="feature-grid">
          {features.map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <span>
                <Icon size={20} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
              <Link href="/events">
                Learn more <ArrowRight size={13} />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section popular-section" id="popular">
        <div className="landing-section-title">
          <span>Popular</span>
          <h2>Popular events right now</h2>
        </div>
        <div className="landing-event-grid">
          {displayed.map((event) => (
            <Link
              className="landing-event-card"
              href={`/events/${event.id}`}
              key={event.id}
            >
              <div className="landing-event-image">
                <img src={event.image} alt="" />
                <span>{event.category}</span>
              </div>
              <div className="landing-event-info">
                <div>
                  <small>{event.date}</small>
                  <strong>{event.title}</strong>
                </div>
                <p>
                  From <b>₦{event.price.toLocaleString()}</b>
                </p>
              </div>
            </Link>
          ))}
        </div>
        <Link className="outline-pill" href="/events">
          View all events
        </Link>
      </section>

      <section className="landing-section">
        <div className="landing-section-title">
          <span>In 3 steps</span>
          <h2>Book tickets in 3 simple steps</h2>
        </div>
        <div className="steps-card">
          <div className="steps-landscape" />
          {[
            [
              "01",
              "Discover events",
              "Explore concerts, conferences and experiences near you.",
            ],
            [
              "02",
              "Choose tickets",
              "Compare tiers and select the number you need.",
            ],
            [
              "03",
              "Get ready to go",
              "Create a free ticket and receive your QR ticket instantly.",
            ],
          ].map(([number, title, text]) => (
            <article key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section" id="updates">
        <div className="landing-section-title">
          <span>Tixora journal</span>
          <h2>Insights & updates</h2>
        </div>
        <div className="article-grid">
          {articles.map((article) => (
            <article key={article.title}>
              <img src={article.image} alt="" />
              <h3>{article.title}</h3>
              <p>{article.text}</p>
              <Link href="/journal">
                Read more <ArrowRight size={13} />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="trust-section">
        <div className="trust-icons">
          <span>Music</span>
          <span>Sport</span>
          <span>Travel</span>
          <span>Food</span>
          <span>Art</span>
          <span>Tech</span>
        </div>
        <h2>
          One place for all your
          <br />
          ticket booking needs.
        </h2>
        <div className="trust-landscape" />
      </section>

      <footer className="landing-footer">
        <div>
          <Link className="footer-logo" href="/">
            Tixora
          </Link>
          <p>Discover, book and host unforgettable events across Nigeria.</p>
        </div>
        <div>
          <strong>Explore</strong>
          <Link href="/">Events</Link>
          <Link href="/dashboard">Organizers</Link>
          <Link href="/signup">Create account</Link>
        </div>
        <div>
          <strong>Support</strong>
          <Link href="/ticket/demo">My tickets</Link>
          <Link href="/dashboard/settings">Contact</Link>
          <Link href="/events">Ticket policy</Link>
        </div>
      </footer>
    </main>
  );
}
