"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Search,
  SlidersHorizontal,
  Ticket,
  X,
} from "lucide-react";
import Header from "@/components/Header";
import { RowSkeleton } from "@/components/Skeletons";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85";

export default function EventsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadEvents() {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key =
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!url || !key) {
        if (!cancelled) {
          setError("Supabase is not configured.");
          setLoading(false);
        }
        return;
      }

      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data, error: sbError } = await supabase
          .from("events")
          .select(
            "id,title,category,venue,city,banner_url,starts_at,status,ticket_tiers(price)",
          )
          .eq("status", "published")
          .order("starts_at", { ascending: true });

        if (sbError) throw sbError;
        if (cancelled) return;

        setEvents(
          (data || []).map((event) => ({
            id: event.id,
            title: event.title,
            category: event.category || "Event",
            date: event.starts_at
              ? new Date(event.starts_at).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Date TBC",
            time: event.starts_at
              ? new Date(event.starts_at).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "Time TBC",
            venue:
              [event.venue, event.city].filter(Boolean).join(", ") ||
              "Venue TBC",
            price: Number(event.ticket_tiers?.[0]?.price || 0),
            image: event.banner_url || FALLBACK_IMAGE,
            status: event.status,
          })),
        );
      } catch (err) {
        if (!cancelled) setError(err?.message || "Could not load events.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadEvents();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(
    () => ["All", ...new Set(events.map((e) => e.category).filter(Boolean))],
    [events],
  );

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((event) => {
      const matchesCategory = category === "All" || event.category === category;
      const haystack =
        `${event.title} ${event.venue} ${event.category}`.toLowerCase();
      return matchesCategory && (!q || haystack.includes(q));
    });
  }, [events, category, query]);

  const hasFilters = query.trim() !== "" || category !== "All";

  return (
    <>
      <Header />

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-4 sm:px-6">
        {/* Heading */}
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-tixora-navy/50">
              Discover
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-tixora-navy sm:text-3xl">
              All events
            </h1>
          </div>
          {!loading && (
            <span className="hidden shrink-0 text-xs font-semibold text-tixora-navy/50 sm:block">
              {filteredEvents.length}{" "}
              {filteredEvents.length === 1 ? "event" : "events"}
            </span>
          )}
        </div>

        {/* Toolbar: compact height, no shadows */}
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative flex h-9 w-full flex-1 items-center gap-2 rounded-xl border border-tixora-navy/15 bg-white px-3 text-tixora-navy focus-within:border-tixora-navy/50 focus-within:ring-1 focus-within:ring-tixora-navy/20">
            <Search
              size={15}
              className="shrink-0 text-tixora-navy/40"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search events, venues or categories"
              aria-label="Search events"
              className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-tixora-navy/40"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-tixora-navy/40 hover:bg-tixora-navy/5 hover:text-tixora-navy"
              >
                <X size={14} />
              </button>
            )}
          </label>

          <div className="relative flex h-9 items-center rounded-xl border border-tixora-navy/15 bg-white px-2 text-tixora-navy focus-within:border-tixora-navy/50 focus-within:ring-1 focus-within:ring-tixora-navy/20 sm:w-44">
            <SlidersHorizontal
              size={14}
              className="mr-1.5 shrink-0 text-tixora-navy/40"
              aria-hidden="true"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              className="h-full w-full cursor-pointer appearance-none bg-transparent pr-4 text-sm font-medium outline-none"
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-2.5 text-[10px] text-tixora-navy/40">
              ▼
            </span>
          </div>
        </div>

        {/* Content states */}
        {loading ? (
          <RowSkeleton count={3} />
        ) : error ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-red-200 bg-red-50/60 px-4 py-12 text-center">
            <Ticket size={26} className="mb-2 text-red-400" />
            <strong className="text-sm font-bold text-red-700">
              Could not load events
            </strong>
            <span className="mt-1 text-xs text-red-600/80">{error}</span>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-tixora-navy/15 bg-white/60 px-4 py-12 text-center">
            <Ticket size={26} className="mb-2 text-tixora-navy/30" />
            <strong className="text-sm font-bold text-tixora-navy">
              No events found
            </strong>
            <span className="mt-1 text-xs text-tixora-navy/50">
              {hasFilters
                ? "Try another category or search phrase."
                : "Check back soon for new events."}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setCategory("All");
                }}
                className="mt-3 rounded-lg bg-tixora-navy px-3 py-1.5 text-xs font-bold text-white active:scale-[0.98]"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-tixora-navy/10 bg-white transition-all hover:-translate-y-0.5 hover:border-tixora-navy/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tixora-navy"
              >
                {/* Image */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-tixora-navy/5">
                  <img
                    src={event.image}
                    alt={event.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
                    {event.category}
                  </span>
                </div>

                {/* Info */}
                <div className="flex flex-1 flex-col gap-2 p-3.5">
                  <div>
                    <small className="block text-[11px] font-bold uppercase tracking-wide text-tixora-navy/50">
                      {event.date}
                    </small>
                    <strong className="mt-0.5 line-clamp-2 block text-[15px] font-extrabold leading-snug text-tixora-navy">
                      {event.title}
                    </strong>
                  </div>

                  <div className="space-y-1 text-xs text-tixora-navy/60">
                    <p className="flex items-center gap-1.5">
                      <CalendarDays size={13} className="shrink-0" />
                      <span className="truncate">{event.time}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin size={13} className="shrink-0" />
                      <span className="truncate">{event.venue}</span>
                    </p>
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-tixora-navy/5 pt-2.5">
                    <span className="flex items-center gap-1 text-xs text-tixora-navy/60">
                      <Ticket size={13} className="shrink-0" />
                      From{" "}
                      <b className="text-sm font-extrabold text-tixora-navy">
                        {event.price > 0
                          ? `₦${event.price.toLocaleString()}`
                          : "Free"}
                      </b>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-tixora-navy transition-transform group-hover:translate-x-0.5">
                      View <ArrowRight size={13} />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
