"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, QrCode } from "lucide-react";
import DashboardSidebar from "@/components/DashboardSidebar";
import { RowSkeleton } from "@/components/Skeletons";

const styles = {
  shell:
    "min-h-dvh bg-[#f7f8f5] min-[641px]:grid min-[641px]:grid-cols-[72px_minmax(0,1fr)] min-[901px]:grid-cols-[240px_minmax(0,1fr)]",
  main: "min-w-0 px-4 pb-10 pt-20 min-[641px]:px-8 min-[641px]:pt-7",
  header: "flex flex-wrap items-end justify-between gap-3",
  eyebrow: "text-xs text-[#777b74]",
  h1: "text-[28px] font-extrabold tracking-[-1.5px]",
  create:
    "inline-flex h-11 items-center gap-2 rounded-xl bg-tixora-navy px-4 text-[13px] font-bold text-white",
  panel:
    "mt-5 overflow-hidden rounded-2xl bg-white ring-1 ring-tixora-surface/5",
  row: "flex flex-wrap items-center gap-3 border-b border-tixora-surface/5 p-4 last:border-b-0",
  image: "h-14 w-14 shrink-0 rounded-xl object-cover",
  text: "min-w-0 flex-1",
  title: "block truncate text-sm font-extrabold",
  meta: "mt-1 block truncate text-xs text-[#777b74]",
  side: "flex items-center gap-3 max-[900px]:w-full max-[900px]:justify-between",
  badge: "rounded-full px-3 py-1 text-[11px] font-bold capitalize",
  sold: "min-w-[70px] text-xs font-bold",
  actions: "flex gap-2",
  icon: "grid h-10 w-10 place-items-center rounded-xl border border-[#e8e8e3] hover:bg-[#f7f8f5]",
  empty: "px-5 py-14 text-center text-sm text-[#777b74]",
};

const fallbackImage =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85";

const ticketsSold = (orders = []) =>
  orders
    .filter((order) => order.status !== "cancelled")
    .flatMap((order) => order.order_items || [])
    .reduce((sum, item) => sum + Number(item.quantity || 0), 0);

export default function MyEventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadEvents() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const { data: organization } = await supabase
          .from("organizations")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();
        if (!organization) return;
        const { data, error: loadError } = await supabase
          .from("events")
          .select(
            "id,title,venue,city,banner_url,starts_at,status,orders(status,order_items(quantity))",
          )
          .eq("organization_id", organization.id)
          .order("created_at", { ascending: false });
        if (loadError) throw loadError;
        setEvents(data || []);
      } catch {
        setError("Could not load your events. Refresh to try again.");
      } finally {
        setLoading(false);
      }
    }
    loadEvents();
  }, []);

  return (
    <div className={styles.shell}>
      <DashboardSidebar active="events" />
      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <span className={styles.eyebrow}>Organizer</span>
            <h1 className={styles.h1}>My events</h1>
          </div>
          <Link className={styles.create} href="/dashboard/events/new">
            <Plus size={17} /> Create event
          </Link>
        </header>

        {loading ? (
          <RowSkeleton count={4} />
        ) : (
          <section className={styles.panel}>
            {events.map((event) => (
              <div className={styles.row} key={event.id}>
                <img
                  className={styles.image}
                  src={event.banner_url || fallbackImage}
                  alt=""
                />
                <div className={styles.text}>
                  <strong className={styles.title}>{event.title}</strong>
                  <span className={styles.meta}>
                    {event.starts_at
                      ? new Date(event.starts_at).toLocaleDateString()
                      : "Date to be confirmed"}
                    , {[event.venue, event.city].filter(Boolean).join(", ")}
                  </span>
                </div>
                <div className={styles.side}>
                  <span
                    className={`${styles.badge} ${event.status === "published" ? "bg-[#edf2f1] text-[#3d737d]" : "bg-[#fff3c4] text-[#806819]"}`}
                  >
                    {String(event.status || "draft").replaceAll("_", " ")}
                  </span>
                  <span className={styles.sold}>
                    {ticketsSold(event.orders).toLocaleString()} sold
                  </span>
                  <div className={styles.actions}>
                    <Link
                      className={styles.icon}
                      href={`/scanner/${event.id}`}
                      aria-label={`Open scanner for ${event.title}`}
                    >
                      <QrCode size={17} />
                    </Link>
                    <Link
                      className={styles.icon}
                      href={`/dashboard/events/${event.id}`}
                      aria-label={`View ${event.title} buyers`}
                    >
                      <ArrowRight size={17} />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
            {!events.length && (
              <p className={styles.empty}>
                {error || "No events yet. Create your first one."}
              </p>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
