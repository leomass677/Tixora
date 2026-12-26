"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  QrCode,
  Search,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import DashboardSidebar from "@/components/DashboardSidebar";
import { CardSkeleton, RowSkeleton } from "@/components/Skeletons";

const styles = {
  shell:
    "min-h-dvh bg-[#f7f8f5] min-[641px]:grid min-[641px]:grid-cols-[72px_minmax(0,1fr)] min-[901px]:grid-cols-[240px_minmax(0,1fr)]",
  main: "min-w-0 px-4 pb-10 pt-20 min-[641px]:px-8 min-[641px]:pt-7",
  back: "inline-flex items-center gap-2 text-xs font-bold text-[#656960]",
  header: "mt-3 flex flex-wrap items-end justify-between gap-4",
  h1: "text-[28px] font-extrabold tracking-[-1.5px]",
  sub: "mt-1 text-xs text-[#777b74]",
  actions: "flex flex-wrap gap-2",
  primary:
    "inline-flex h-11 items-center gap-2 rounded-xl bg-tixora-navy px-4 text-[13px] font-bold text-white",
  button:
    "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e8e8e3] bg-white px-4 text-[13px] font-bold",
  danger:
    "inline-flex h-11 items-center justify-center rounded-xl border-0 bg-tixora-red px-4 text-[13px] font-bold text-white",
  kpis: "mt-5 grid gap-3 sm:grid-cols-3",
  kpi: "rounded-2xl bg-white p-5 ring-1 ring-tixora-surface/5",
  kpiLabel: "flex items-center gap-2 text-xs font-semibold text-[#777b74]",
  kpiValue: "mt-3 block text-2xl font-extrabold text-tixora-navy",
  panel:
    "mt-5 overflow-hidden rounded-2xl bg-white ring-1 ring-tixora-surface/5",
  toolbar:
    "flex flex-wrap items-center justify-between gap-3 border-b border-tixora-surface/5 p-4",
  controls: "flex w-full flex-col gap-2 sm:w-auto sm:flex-row",
  search: "flex h-11 items-center gap-2 rounded-xl bg-[#f7f8f5] px-3",
  searchInput:
    "h-full min-w-0 flex-1 border-0 bg-transparent text-sm outline-none",
  select: "h-11 rounded-xl border border-[#e8e8e3] bg-white px-3 text-sm",
  row: "grid gap-2 border-b border-tixora-surface/5 p-4 text-xs last:border-b-0 min-[1100px]:grid-cols-[1.4fr_1.2fr_1fr_110px_120px] min-[1100px]:items-center min-[1100px]:gap-4",
  strong: "block break-words text-sm font-bold",
  muted: "block break-all text-[#777b74]",
  badge: "w-fit rounded-full px-3 py-1 text-[11px] font-bold",
  empty: "px-5 py-12 text-center text-sm text-[#777b74]",
  error:
    "mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700",
  backdrop:
    "fixed inset-0 z-[110] flex items-end justify-center bg-tixora-surface/50 sm:items-center sm:p-4",
  modal: "w-full max-w-[420px] rounded-t-3xl bg-white p-6 sm:rounded-3xl",
};

const tones = {
  "Checked in": "bg-[#edf2f1] text-[#3d737d]",
  "Not checked in": "bg-[#fff3c4] text-[#806819]",
  Cancelled: "bg-red-50 text-red-700",
};

// Quotes a CSV value and stops spreadsheet apps reading it as a formula
const csvCell = (value) => {
  let text = String(value ?? "");
  if (/^[=@\t\r]|^[+-](?![\d\s]+$)/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};

export default function EventSalesPage({ params }) {
  const { id } = use(params);
  const [event, setEvent] = useState(null);
  const [buyers, setBuyers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const isUuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
        const { data, error: eventError } = await supabase
          .from("events")
          .select("id,title,venue,city,starts_at,status")
          .eq(isUuid ? "id" : "slug", id)
          .maybeSingle();
        if (eventError) throw eventError;
        if (!data) return;
        setEvent(data);

        const { data: orders, error: orderError } = await supabase
          .from("orders")
          .select(
            "id,buyer_name,buyer_email,buyer_phone,buyer_gender,total,created_at,status,tickets(status),order_items(quantity,ticket_tiers(name))",
          )
          .eq("event_id", data.id)
          .order("created_at", { ascending: false });
        if (orderError) throw orderError;

        setBuyers(
          (orders || []).map((order) => ({
            id: order.id,
            name: order.buyer_name
              .split(/\s+/)
              .map((name) => name.charAt(0).toLocaleUpperCase() + name.slice(1))
              .join(" "),
            email: order.buyer_email,
            phone: order.buyer_phone,
            gender: order.buyer_gender || "Not set",
            tier:
              order.order_items?.[0]?.ticket_tiers?.name || "General Admission",
            quantity:
              order.order_items?.reduce(
                (sum, item) => sum + Number(item.quantity || 0),
                0,
              ) || 0,
            amount: Number(order.total || 0),
            purchasedAt: new Date(order.created_at).toLocaleString(),
            status:
              order.status === "cancelled"
                ? "Cancelled"
                : order.tickets?.length &&
                    order.tickets.every(
                      (ticket) => ticket.status === "checked_in",
                    )
                  ? "Checked in"
                  : "Not checked in",
          })),
        );
      } catch {
        setError("Could not load this event. Refresh to try again.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const matches = buyers.filter(
    (buyer) =>
      `${buyer.name} ${buyer.email} ${buyer.phone} ${buyer.id}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "All" || buyer.status === filter),
  );
  const active = buyers.filter((buyer) => buyer.status !== "Cancelled");
  const sold = active.reduce((sum, buyer) => sum + buyer.quantity, 0);
  const gross = active.reduce((sum, buyer) => sum + buyer.amount, 0);
  const checkedIn = active.filter(
    (buyer) => buyer.status === "Checked in",
  ).length;
  const cancelled = event?.status === "cancelled";

  function exportCsv() {
    const columns = [
      "Ticket ID",
      "Name",
      "Email",
      "Phone",
      "Gender",
      "Tier",
      "Quantity",
      "Amount",
      "Purchased At",
      "Status",
    ];
    const keys = [
      "id",
      "name",
      "email",
      "phone",
      "gender",
      "tier",
      "quantity",
      "amount",
      "purchasedAt",
      "status",
    ];
    const csv = [
      columns,
      ...matches.map((buyer) => keys.map((key) => buyer[key])),
    ]
      .map((row) => row.map(csvCell).join(","))
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${event.id}-buyers.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function cancelEvent() {
    setCancelling(true);
    setError("");
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const change = {
        status: "cancelled",
        cancelled_at: new Date().toISOString(),
      };
      const check = ({ error: failed }) => {
        if (failed) throw failed;
      };

      const orders = await supabase
        .from("orders")
        .select("id")
        .eq("event_id", event.id);
      check(orders);
      const orderIds = orders.data.map((order) => order.id);
      if (orderIds.length) {
        check(
          await supabase
            .from("tickets")
            .update(change)
            .in("order_id", orderIds),
        );
        check(await supabase.from("orders").update(change).in("id", orderIds));
      }
      // Last, so a failure above leaves the button available to retry
      check(
        await supabase
          .from("events")
          .update(change)
          .eq("id", event.id)
          .select("id")
          .single(),
      );

      setEvent((current) => ({ ...current, status: "cancelled" }));
      setBuyers((rows) => rows.map((row) => ({ ...row, status: "Cancelled" })));
    } catch (failed) {
      setError(failed.message || "Could not cancel the event.");
    } finally {
      setCancelling(false);
      setConfirming(false);
    }
  }

  const kpis = [
    [Users, "Tickets sold", sold, `${active.length} orders`],
    [Wallet, "Gross sales", `₦${gross.toLocaleString()}`, "Before commission"],
    [
      Ticket,
      "Orders checked in",
      checkedIn,
      `${active.length - checkedIn} not checked in`,
    ],
  ];

  return (
    <div className={styles.shell}>
      <DashboardSidebar active="events" />
      <main className={styles.main}>
        <Link className={styles.back} href="/dashboard/events">
          <ArrowLeft size={16} /> My events
        </Link>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <>
            <div className="mt-5">
              <CardSkeleton count={3} />
            </div>
            <RowSkeleton count={4} />
          </>
        ) : !event ? (
          <p className={styles.empty}>Event not found.</p>
        ) : (
          <>
            <header className={styles.header}>
              <div>
                <h1 className={styles.h1}>{event.title}</h1>
                <p className={styles.sub}>
                  {event.starts_at
                    ? new Date(event.starts_at).toLocaleDateString()
                    : "Date to be confirmed"}
                  , {[event.venue, event.city].filter(Boolean).join(", ")}
                </p>
              </div>
              <div className={styles.actions}>
                <Link className={styles.primary} href={`/scanner/${event.id}`}>
                  <QrCode size={16} /> Open scanner
                </Link>
                <button
                  type="button"
                  className={styles.button}
                  onClick={exportCsv}
                >
                  <Download size={16} /> Export CSV
                </button>
                <button
                  type="button"
                  className={`${styles.button} text-tixora-red`}
                  disabled={cancelled}
                  onClick={() => setConfirming(true)}
                >
                  {cancelled ? "Event cancelled" : "Cancel event"}
                </button>
              </div>
            </header>

            <section className={styles.kpis}>
              {kpis.map(([Icon, label, value, note]) => (
                <div className={styles.kpi} key={label}>
                  <span className={styles.kpiLabel}>
                    <Icon size={15} /> {label}
                  </span>
                  <strong className={styles.kpiValue}>{value}</strong>
                  <small className={styles.sub}>{note}</small>
                </div>
              ))}
            </section>

            <section className={styles.panel}>
              <div className={styles.toolbar}>
                <div>
                  <h2 className="text-lg font-extrabold">Ticket buyers</h2>
                  <p className={styles.sub}>{matches.length} matching</p>
                </div>
                <div className={styles.controls}>
                  <label className={styles.search}>
                    <Search size={16} />
                    <input
                      className={styles.searchInput}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search buyer"
                      aria-label="Search buyer"
                    />
                  </label>
                  <select
                    className={styles.select}
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    aria-label="Filter by status"
                  >
                    {["All", "Checked in", "Not checked in", "Cancelled"].map(
                      (option) => (
                        <option key={option}>{option}</option>
                      ),
                    )}
                  </select>
                </div>
              </div>
              {matches.map((buyer) => (
                <div className={styles.row} key={buyer.id}>
                  <div>
                    <strong className={styles.strong}>{buyer.name}</strong>
                    <span className={styles.muted}>{buyer.email}</span>
                    <span className={styles.muted}>
                      {buyer.phone}, {buyer.gender}
                    </span>
                  </div>
                  <div>
                    <strong className={styles.strong}>
                      {buyer.quantity} × {buyer.tier}
                    </strong>
                    <span className={styles.muted}>{buyer.id}</span>
                  </div>
                  <span className={styles.muted}>{buyer.purchasedAt}</span>
                  <strong className={styles.strong}>
                    ₦{buyer.amount.toLocaleString()}
                  </strong>
                  <span className={`${styles.badge} ${tones[buyer.status]}`}>
                    {buyer.status}
                  </span>
                </div>
              ))}
              {!matches.length && (
                <p className={styles.empty}>
                  {buyers.length
                    ? "No buyers match your search."
                    : "No tickets sold yet."}
                </p>
              )}
            </section>
          </>
        )}
      </main>

      {confirming && (
        <div className={styles.backdrop}>
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
          >
            <h2 id="cancel-title" className="text-lg font-extrabold">
              Cancel this event?
            </h2>
            <p className="mt-2 text-sm text-[#656960]">
              All its tickets will stop being valid.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className={styles.button}
                disabled={cancelling}
                onClick={() => setConfirming(false)}
              >
                Keep event
              </button>
              <button
                type="button"
                className={styles.danger}
                disabled={cancelling}
                onClick={cancelEvent}
              >
                {cancelling ? "Cancelling…" : "Cancel event"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
