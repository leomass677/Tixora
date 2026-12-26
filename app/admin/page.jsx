"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CardSkeleton, RowSkeleton } from "@/components/Skeletons";
import {
  CalendarDays,
  CircleAlert,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  Phone,
  Search,
  ShieldCheck,
  Unlock,
  UserRound,
  Users,
  X,
} from "lucide-react";

const styles = {
  shell:
    "min-h-dvh bg-[#f7f8f5] min-[641px]:grid min-[641px]:grid-cols-[72px_minmax(0,1fr)] min-[901px]:grid-cols-[240px_minmax(0,1fr)]",

  sidebar:
    "sticky top-0 flex h-dvh flex-col self-start overflow-y-auto bg-tixora-navy px-4 py-6 max-[901px]:px-2 max-[641px]:hidden",
  drawerBackdrop:
    "fixed inset-0 z-[100] flex bg-tixora-surface/50 min-[641px]:hidden",
  drawer:
    "flex h-dvh w-[min(300px,85vw)] flex-col overflow-y-auto bg-tixora-navy px-4 py-5",
  brand: "mb-6 px-2 text-[20px] font-extrabold tracking-[-1px] text-white",
  navItem:
    "flex h-11 w-full shrink-0 items-center gap-3 rounded-xl border-0 px-3 text-left text-[13px] font-semibold",
  navIdle: "bg-transparent text-white/70 hover:bg-white/5 hover:text-white",
  navActive: "bg-white/10 text-white [&>svg]:text-tixora-cream",
  compact: "max-[901px]:justify-center max-[901px]:px-0",
  compactLabel: "max-[901px]:sr-only",
  signOut:
    "mt-auto flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl border-0 bg-white/5 text-[13px] font-semibold text-red-300",

  main: "min-w-0 px-4 py-5 pb-24 sm:px-8 sm:py-7",
  header: "mb-6 flex items-center gap-3",
  menuButton:
    "hidden h-11 w-11 shrink-0 place-items-center rounded-xl border-0 bg-white text-tixora-ink ring-1 ring-tixora-surface/5 max-[641px]:grid",
  eyebrow: "block text-xs text-[#777b74]",
  h1: "text-2xl font-extrabold tracking-[-1px]",

  kpis: "grid grid-cols-2 gap-3 min-[1100px]:grid-cols-4",
  kpi: "rounded-2xl border-0 bg-white p-4 text-left ring-1 ring-tixora-surface/5 hover:ring-tixora-teal/40 sm:p-5",
  kpiLabel: "block text-xs font-semibold text-[#777b74]",
  kpiValue: "mt-3 block text-3xl font-extrabold text-tixora-navy",

  panel:
    "mt-5 overflow-hidden rounded-2xl bg-white ring-1 ring-tixora-surface/5",
  panelHead:
    "flex flex-wrap items-center justify-between gap-3 border-b border-tixora-surface/5 px-4 py-4 sm:px-5",
  h2: "text-lg font-extrabold",
  sub: "mt-0.5 text-xs text-[#777b74]",
  search:
    "flex h-11 w-full items-center gap-2 rounded-xl bg-[#f7f8f5] px-3 text-[#777b74] sm:w-72",
  searchInput:
    "h-full min-w-0 flex-1 border-0 bg-transparent text-sm text-tixora-ink outline-none",

  row: "flex flex-wrap items-center gap-3 border-b border-tixora-surface/5 px-4 py-3.5 last:border-b-0 sm:px-5",
  userRow:
    "flex w-full items-center gap-3 border-0 border-b border-tixora-surface/5 bg-white px-4 py-3.5 text-left last:border-b-0 hover:bg-[#f9faf8] sm:px-5",
  rowIcon:
    "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-tixora-teal/10 text-tixora-teal",
  avatar:
    "grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tixora-cream text-xs font-extrabold text-tixora-navy",
  rowText: "flex min-w-0 flex-1 flex-col",
  rowTitle: "truncate text-sm font-bold",
  rowMeta: "mt-0.5 truncate text-xs text-[#777b74]",
  actions: "flex gap-2 max-[641px]:w-full max-[641px]:[&>button]:flex-1",
  button:
    "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#e8e8e3] bg-white px-3 text-xs font-bold text-tixora-ink hover:bg-[#f7f8f5]",
  badge: "shrink-0 rounded-full px-3 py-1 text-[11px] font-bold capitalize",
  badgeOk: "bg-[#edf2f1] text-[#3d737d]",
  badgeWarn: "bg-[#fff3c4] text-[#806819]",
  empty: "px-5 py-12 text-center text-sm text-[#777b74]",

  toast:
    "fixed bottom-4 left-1/2 z-[130] w-[min(420px,calc(100%-32px))] -translate-x-1/2 rounded-xl px-4 py-3 text-center text-sm font-bold text-white",
  overlay: "fixed inset-0 z-[110] flex justify-end bg-tixora-surface/40",
  profile:
    "flex h-dvh w-full max-w-[420px] flex-col gap-5 overflow-y-auto bg-white p-5",
  profileHead: "flex items-start justify-between gap-3",
  closeButton:
    "grid h-10 w-10 shrink-0 place-items-center rounded-full border-0 bg-[#f1f2ee]",
  property:
    "flex items-center gap-3 border-b border-tixora-surface/5 py-3 text-[#777b74]",
  propertyValue: "block break-all text-sm font-bold text-tixora-ink",
  note: "rounded-xl bg-[#fff7d6] p-4 text-sm text-[#7c6512]",
  modalBackdrop:
    "fixed inset-0 z-[120] flex items-end justify-center bg-tixora-surface/50 sm:items-center sm:p-4",
  modal:
    "flex w-full max-w-[440px] flex-col gap-4 rounded-t-3xl bg-white p-6 sm:rounded-3xl",
  textarea:
    "min-h-24 w-full rounded-xl border border-[#e5e7e1] p-3 text-base outline-none focus:border-tixora-teal",
  danger:
    "inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border-0 bg-tixora-red px-4 text-sm font-bold text-white",
  safe: "inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border-0 bg-tixora-navy px-4 text-sm font-bold text-white",
};

const tabs = [
  ["Overview", LayoutDashboard],
  ["Users", Users],
  ["Events", CalendarDays],
  ["Reports", CircleAlert],
  ["Audit log", History],
];

const nameOf = (user) => user.full_name || user.email || "Unnamed user";
const initials = (user) =>
  nameOf(user)
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
const readable = (text) => (text || "").replaceAll("_", " ");
const when = (date) => (date ? new Date(date).toLocaleString() : "Unknown");
const badge = (warn) =>
  `${styles.badge} ${warn ? styles.badgeWarn : styles.badgeOk}`;

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [reports, setReports] = useState([]);
  const [audit, setAudit] = useState([]);
  const [toast, setToast] = useState(null);
  const [userQuery, setUserQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [confirm, setConfirm] = useState(null); // { type: 'user' | 'event', item }
  const [reason, setReason] = useState("");

  const notify = (text, error = false) => setToast({ text, error });

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    async function loadData() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const newest = (table, columns) =>
          supabase
            .from(table)
            .select(columns)
            .order("created_at", { ascending: false });
        const results = await Promise.all([
          newest(
            "profiles",
            "id,full_name,email,phone,gender,role,suspended,suspended_at,suspension_reason,created_at",
          ),
          newest(
            "events",
            "id,title,status,category,city,created_at,organization_id",
          ),
          newest(
            "reports",
            "id,event_id,reason,status,buyer_email,reference,created_at",
          ),
          newest(
            "admin_actions",
            "id,admin_id,action,target_type,target_id,metadata,created_at",
          ),
        ]);
        const [profiles, eventRows, reportRows, actions] = results.map(
          (result) => result.data || [],
        );
        setUsers(profiles);
        setEvents(eventRows);
        setReports(reportRows);
        setAudit(actions);
        const failed = results.find((result) => result.error);
        if (failed) notify(failed.error.message, true);
      } catch (error) {
        notify(error.message || "Could not load admin data.", true);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Saves one change, records it in the audit log, then updates the screen
  async function save({
    table,
    id,
    changes,
    action,
    targetType,
    metadata,
    setRows,
    success,
  }) {
    setSaving(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error } = await supabase.from(table).update(changes).eq("id", id);
      if (error) throw error;
      setRows((rows) =>
        rows.map((row) => (row.id === id ? { ...row, ...changes } : row)),
      );

      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data: entry, error: logError } = await supabase
        .from("admin_actions")
        .insert({
          admin_id: user?.id,
          action,
          target_type: targetType,
          target_id: id,
          metadata,
        })
        .select()
        .maybeSingle();
      if (entry) setAudit((rows) => [entry, ...rows]);
      notify(
        logError ? `${success} The audit log was not updated.` : success,
        Boolean(logError),
      );
      setConfirm(null);
    } catch (error) {
      notify(error.message || "Could not save the change.", true);
    } finally {
      setSaving(false);
    }
  }

  function toggleUser(user) {
    const suspended = !user.suspended;
    const note = suspended ? reason.trim() || null : null;
    save({
      table: "profiles",
      id: user.id,
      changes: {
        suspended,
        suspended_at: suspended ? new Date().toISOString() : null,
        suspension_reason: note,
      },
      action: suspended ? "suspend_user" : "restore_user",
      targetType: "profile",
      metadata: { email: user.email, reason: note },
      setRows: setUsers,
      success: suspended ? "User suspended." : "User restored.",
    });
  }

  function updateEventStatus(event, status) {
    const suspended = status === "suspended";
    save({
      table: "events",
      id: event.id,
      changes: {
        status,
        suspended_at: suspended ? new Date().toISOString() : null,
      },
      action: suspended ? "suspend_event" : "restore_event",
      targetType: "event",
      metadata: { title: event.title },
      setRows: setEvents,
      success: suspended ? "Event suspended." : "Event restored.",
    });
  }

  function updateReport(report, status) {
    save({
      table: "reports",
      id: report.id,
      changes: { status },
      action: `report_${status}`,
      targetType: "report",
      metadata: { event_id: report.event_id },
      setRows: setReports,
      success: `Report marked ${status}.`,
    });
  }

  async function logout() {
    await fetch("/auth/logout", { method: "POST", cache: "no-store" }).catch(
      () => {},
    );
    const { createClient } = await import("@/lib/supabase/client");
    await createClient()
      .auth.signOut()
      .catch(() => {});
    Object.keys(localStorage).forEach((key) => {
      if (
        key.startsWith("sb-") ||
        key.includes("supabase") ||
        key.includes("auth-token")
      ) {
        localStorage.removeItem(key);
      }
    });
    sessionStorage.clear();
    router.replace("/admin/login");
    router.refresh();
  }

  const openReports = reports.filter(
    (report) => report.status === "open",
  ).length;
  const selected = users.find((user) => user.id === selectedId);
  const history = audit.filter(
    (item) => item.target_type === "profile" && item.target_id === selectedId,
  );
  const matches = users.filter((user) =>
    `${user.full_name || ""} ${user.email || ""} ${user.phone || ""}`
      .toLowerCase()
      .includes(userQuery.toLowerCase()),
  );
  const stats = [
    ["Registered users", users.length, "Users"],
    ["Platform events", events.length, "Events"],
    ["Open reports", openReports, "Reports"],
    ["Suspended users", users.filter((user) => user.suspended).length, "Users"],
  ];

  function renderNav(compact) {
    return (
      <>
        <Link
          className={`${styles.brand} ${compact ? "max-[901px]:text-center max-[901px]:text-sm" : ""}`}
          href="/"
        >
          Tixora
        </Link>
        <nav className="flex flex-col gap-1.5" aria-label="Admin">
          {tabs.map(([label, Icon]) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-current={tab === label ? "page" : undefined}
              className={`${styles.navItem} ${compact ? styles.compact : ""} ${tab === label ? styles.navActive : styles.navIdle}`}
              onClick={() => {
                setTab(label);
                setMenuOpen(false);
              }}
            >
              <Icon size={18} aria-hidden="true" />
              <span className={compact ? styles.compactLabel : ""}>
                {label}
              </span>
            </button>
          ))}
        </nav>
        <button
          type="button"
          className={styles.signOut}
          onClick={logout}
          title="Sign out"
        >
          <LogOut size={16} aria-hidden="true" />
          <span className={compact ? styles.compactLabel : ""}>Sign out</span>
        </button>
      </>
    );
  }

  function renderActivity(items) {
    if (!items.length)
      return <p className={styles.empty}>No admin actions recorded.</p>;
    return items.map((item) => (
      <div className={styles.row} key={item.id}>
        <span className={styles.rowIcon}>
          <ShieldCheck size={18} />
        </span>
        <div className={styles.rowText}>
          <strong className={`${styles.rowTitle} capitalize`}>
            {readable(item.action)}
          </strong>
          <span className={styles.rowMeta}>
            {item.target_type}, {when(item.created_at)}
          </span>
        </div>
      </div>
    ));
  }

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>{renderNav(true)}</aside>
      {menuOpen && (
        <div
          className={styles.drawerBackdrop}
          onMouseDown={(e) =>
            e.target === e.currentTarget && setMenuOpen(false)
          }
        >
          <aside className={styles.drawer}>{renderNav(false)}</aside>
        </div>
      )}

      <main className={styles.main}>
        <header className={styles.header}>
          <button
            type="button"
            className={styles.menuButton}
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div>
            <span className={styles.eyebrow}>Platform administration</span>
            <h1 className={styles.h1}>{tab}</h1>
          </div>
        </header>

        {loading ? (
          tab === "Overview" ? (
            <CardSkeleton count={4} className={styles.kpis} />
          ) : (
            <RowSkeleton count={5} />
          )
        ) : (
          <>
            {tab === "Overview" && (
              <>
                <section className={styles.kpis}>
                  {stats.map(([label, value, target]) => (
                    <button
                      type="button"
                      className={styles.kpi}
                      key={label}
                      onClick={() => setTab(target)}
                    >
                      <span className={styles.kpiLabel}>{label}</span>
                      <strong className={styles.kpiValue}>{value}</strong>
                    </button>
                  ))}
                </section>
                <section className={styles.panel}>
                  <div className={styles.panelHead}>
                    <h2 className={styles.h2}>Recent activity</h2>
                  </div>
                  {renderActivity(audit.slice(0, 8))}
                </section>
              </>
            )}

            {tab === "Users" && (
              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <div>
                    <h2 className={styles.h2}>Registered users</h2>
                    <p className={styles.sub}>{users.length} accounts</p>
                  </div>
                  <label className={styles.search}>
                    <Search size={16} />
                    <input
                      className={styles.searchInput}
                      value={userQuery}
                      onChange={(e) => setUserQuery(e.target.value)}
                      placeholder="Search name, email or phone"
                      aria-label="Search users"
                    />
                  </label>
                </div>
                {matches.map((user) => (
                  <button
                    type="button"
                    className={styles.userRow}
                    key={user.id}
                    onClick={() => setSelectedId(user.id)}
                  >
                    <span className={styles.avatar}>{initials(user)}</span>
                    <span className={styles.rowText}>
                      <strong className={styles.rowTitle}>
                        {user.full_name || "Unnamed user"}
                      </strong>
                      <span className={styles.rowMeta}>{user.email}</span>
                    </span>
                    <span className={badge(user.suspended)}>
                      {user.suspended ? "Suspended" : user.role}
                    </span>
                  </button>
                ))}
                {!matches.length && (
                  <p className={styles.empty}>No users match your search.</p>
                )}
              </section>
            )}

            {tab === "Events" && (
              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <div>
                    <h2 className={styles.h2}>Platform events</h2>
                    <p className={styles.sub}>{events.length} events</p>
                  </div>
                </div>
                {events.map((event) => (
                  <div className={styles.row} key={event.id}>
                    <span className={styles.rowIcon}>
                      <CalendarDays size={18} />
                    </span>
                    <div className={styles.rowText}>
                      <strong className={styles.rowTitle}>{event.title}</strong>
                      <span className={styles.rowMeta}>
                        {event.category}, {event.city || "No city"}
                      </span>
                    </div>
                    <span
                      className={badge(
                        ["pending_review", "suspended"].includes(event.status),
                      )}
                    >
                      {readable(event.status)}
                    </span>
                    <div className={styles.actions}>
                      {event.status === "suspended" ? (
                        <button
                          type="button"
                          className={styles.button}
                          disabled={saving}
                          onClick={() => updateEventStatus(event, "published")}
                        >
                          <Unlock size={15} /> Restore
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={styles.button}
                          disabled={saving}
                          onClick={() =>
                            setConfirm({ type: "event", item: event })
                          }
                        >
                          <Lock size={15} /> Suspend
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {!events.length && (
                  <p className={styles.empty}>No events created.</p>
                )}
              </section>
            )}

            {tab === "Reports" && (
              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <div>
                    <h2 className={styles.h2}>Event reports</h2>
                    <p className={styles.sub}>{openReports} open</p>
                  </div>
                </div>
                {reports.map((report) => (
                  <div className={styles.row} key={report.id}>
                    <span className={styles.rowIcon}>
                      <CircleAlert size={18} />
                    </span>
                    <div className={styles.rowText}>
                      <strong className="break-words text-sm font-bold">
                        {report.reason}
                      </strong>
                      <span className={styles.rowMeta}>
                        {report.reference}, {report.buyer_email || "Anonymous"}
                      </span>
                    </div>
                    <span className={badge(report.status === "open")}>
                      {report.status}
                    </span>
                    <div className={styles.actions}>
                      {["resolved", "dismissed"]
                        .filter((status) => status !== report.status)
                        .map((status) => (
                          <button
                            type="button"
                            key={status}
                            className={styles.button}
                            disabled={saving}
                            onClick={() => updateReport(report, status)}
                          >
                            {status === "resolved" ? "Resolve" : "Dismiss"}
                          </button>
                        ))}
                    </div>
                  </div>
                ))}
                {!reports.length && (
                  <p className={styles.empty}>No event reports.</p>
                )}
              </section>
            )}

            {tab === "Audit log" && (
              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <div>
                    <h2 className={styles.h2}>Admin actions</h2>
                    <p className={styles.sub}>{audit.length} actions</p>
                  </div>
                </div>
                {renderActivity(audit)}
              </section>
            )}
          </>
        )}
      </main>

      {selected && (
        <div
          className={styles.overlay}
          onMouseDown={(e) =>
            e.target === e.currentTarget && setSelectedId(null)
          }
        >
          <aside
            className={styles.profile}
            aria-label={`Details for ${nameOf(selected)}`}
          >
            <div className={styles.profileHead}>
              <div className="flex min-w-0 items-center gap-3">
                <span className={styles.avatar}>{initials(selected)}</span>
                <div className="min-w-0">
                  <h2 className={`${styles.h2} truncate`}>
                    {selected.full_name || "Unnamed user"}
                  </h2>
                  <span className={badge(selected.suspended)}>
                    {selected.suspended ? "Suspended" : selected.role}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setSelectedId(null)}
                aria-label="Close user details"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              {[
                [Mail, "Email", selected.email],
                [Phone, "Phone", selected.phone || "Not provided"],
                [UserRound, "Gender", selected.gender || "Not set"],
                [CalendarDays, "Member since", when(selected.created_at)],
              ].map(([Icon, label, value]) => (
                <div className={styles.property} key={label}>
                  <Icon size={16} />
                  <div className="min-w-0">
                    <small>{label}</small>
                    <strong className={styles.propertyValue}>{value}</strong>
                  </div>
                </div>
              ))}
            </div>

            {selected.suspended && (
              <div className={styles.note}>
                <strong className="block">Suspension reason</strong>
                {selected.suspension_reason || "No reason recorded"}
                <small className="mt-1 block">
                  {when(selected.suspended_at)}
                </small>
              </div>
            )}

            <div>
              <h3 className="text-sm font-extrabold">Account history</h3>
              {history.map((item) => (
                <p className="mt-2 text-xs text-[#656960]" key={item.id}>
                  <strong className="capitalize">
                    {readable(item.action)}
                  </strong>
                  , {when(item.created_at)}
                </p>
              ))}
              {!history.length && (
                <p className="mt-2 text-xs text-[#777b74]">
                  No account actions recorded.
                </p>
              )}
            </div>

            {selected.role !== "admin" && (
              <div className="mt-auto flex">
                <button
                  type="button"
                  className={selected.suspended ? styles.safe : styles.danger}
                  onClick={() => {
                    setReason("");
                    setConfirm({ type: "user", item: selected });
                  }}
                >
                  {selected.suspended ? (
                    <Unlock size={16} />
                  ) : (
                    <Lock size={16} />
                  )}
                  {selected.suspended ? "Unsuspend user" : "Suspend user"}
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {confirm &&
        (() => {
          const { type, item } = confirm;
          const restoring = type === "user" && item.suspended;
          return (
            <div
              className={styles.modalBackdrop}
              onMouseDown={(e) =>
                e.target === e.currentTarget && setConfirm(null)
              }
            >
              <div
                className={styles.modal}
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirm-title"
              >
                <h2 id="confirm-title" className={styles.h2}>
                  {restoring ? "Restore this user?" : `Suspend this ${type}?`}
                </h2>
                <p className="text-sm text-[#656960]">
                  {type === "event"
                    ? `“${item.title}” will be marked as suspended.`
                    : restoring
                      ? `${nameOf(item)} will regain access based on their current role.`
                      : `${nameOf(item)} will lose access to organizer and scanner areas.`}
                </p>
                {type === "user" && !restoring && (
                  <label className="text-xs font-bold">
                    Suspension reason
                    <textarea
                      className={styles.textarea}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Why is this account being suspended?"
                    />
                  </label>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={`${styles.button} h-12 flex-1`}
                    onClick={() => setConfirm(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={restoring ? styles.safe : styles.danger}
                    disabled={saving}
                    onClick={() =>
                      type === "user"
                        ? toggleUser(item)
                        : updateEventStatus(item, "suspended")
                    }
                  >
                    {saving
                      ? "Saving…"
                      : restoring
                        ? "Restore account"
                        : `Suspend ${type}`}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {toast && (
        <div
          className={`${styles.toast} ${toast.error ? "bg-tixora-red" : "bg-green-700"}`}
          role="status"
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
