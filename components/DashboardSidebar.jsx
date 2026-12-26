"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Settings,
  Ticket,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";

/*
  All sidebar styles. Uses the Tixora theme colors and inherits Inter from :root.
  max-[901px] = icon-only rail (matches the 900px breakpoint)
  max-[641px] = slide-in drawer (matches the 640px breakpoint)
*/
const styles = {
  // Desktop frame: flush to the screen edge, full height
  aside: "sticky top-0 flex h-dvh self-start max-[641px]:hidden",
  panel:
    "flex min-h-0 w-full flex-col overflow-y-auto bg-tixora-navy px-4 py-6 max-[901px]:px-2",

  // Brand
  brand:
    "mb-6 flex shrink-0 items-center gap-2.5 px-2 max-[901px]:justify-center max-[901px]:px-0",
  brandMark:
    "grid h-8 w-8 place-items-center rounded-xl bg-white/10 text-tixora-cream",
  brandName: "text-[20px] font-extrabold tracking-[-1px] text-white",

  // Navigation
  nav: "flex flex-col",
  group: "flex flex-col gap-1.5",
  divider: "mx-3 my-4 h-px shrink-0 bg-white/10",
  item: "flex h-11 w-full shrink-0 items-center gap-3 rounded-xl border-0 px-3 text-left text-[13px] font-semibold",
  itemIdle: "bg-transparent text-white/70 hover:bg-white/5 hover:text-white",
  itemActive: "bg-white/10 text-white [&>svg]:text-tixora-cream",
  itemDisabled: "bg-transparent text-white/70",
  itemCompact: "max-[901px]:justify-center max-[901px]:px-0",
  labelCompact: "max-[901px]:sr-only",

  // Bottom area
  footer: "mt-auto flex shrink-0 flex-col gap-1 pt-6",
  profile:
    "mt-3 flex items-center gap-3 rounded-2xl bg-white/5 p-2.5 max-[901px]:justify-center max-[901px]:bg-transparent max-[901px]:p-0",
  avatar:
    "relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tixora-cream text-[12px] font-extrabold text-tixora-navy",
  avatarImage: "h-full w-full rounded-full object-cover",
  onlineDot:
    "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-tixora-navy bg-green-500",
  profileText: "flex min-w-0 flex-col max-[901px]:hidden",
  profileName: "truncate text-[13px] font-extrabold text-white",
  profileEmail: "truncate text-[11px] text-white/60",
  signOut:
    "mt-1.5 flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl border-0 bg-transparent text-[13px] font-semibold text-red-300 hover:bg-white/5",

  // Mobile
  menuButton:
    "fixed left-4 top-4 z-[70] hidden h-10 w-10 place-items-center rounded-xl border-0 bg-white text-tixora-surface shadow-[0_4px_16px_rgba(14,17,22,0.06)] ring-1 ring-tixora-surface/5 max-[641px]:grid",
  backdrop:
    "fixed inset-0 z-[100] hidden bg-tixora-surface/25 backdrop-blur-sm max-[641px]:flex",
  drawer:
    "flex h-dvh w-[min(300px,85vw)] flex-col overflow-y-auto bg-tixora-navy px-4 py-5",
  drawerHeading: "flex items-start justify-between",
  closeButton:
    "grid h-8 w-8 shrink-0 place-items-center rounded-full border-0 bg-white/10 text-white",
};

export default function DashboardSidebar({ active }) {
  const [scannerHref, setScannerHref] = useState("");
  const [account, setAccount] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();

  async function logout() {
    setSigningOut(true);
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
    router.replace("/login");
    router.refresh();
  }

  useEffect(() => {
    async function loadSidebarData() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const meta = user.user_metadata ?? {};
        setAccount({
          name:
            meta.full_name ||
            meta.name ||
            user.email?.split("@")[0] ||
            "Account",
          email: user.email || user.phone || "",
          avatarUrl: meta.avatar_url || "",
        });

        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        if (profile?.role === "scanner") {
          const { data: assignments } = await supabase
            .from("event_staff")
            .select("event_id")
            .eq("profile_id", user.id)
            .limit(1);
          if (assignments?.[0]?.event_id)
            setScannerHref(`/scanner/${assignments[0].event_id}`);
          return;
        }

        const { data: organization } = await supabase
          .from("organizations")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();
        if (organization) {
          const { data: event } = await supabase
            .from("events")
            .select("id")
            .eq("organization_id", organization.id)
            .neq("status", "cancelled")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (event?.id) setScannerHref(`/scanner/${event.id}`);
          else setScannerHref("/scanner");
        }
      } catch {}
    }
    loadSidebarData();
  }, []);

  const mainLinks = [
    ["overview", "/dashboard", LayoutDashboard, "Overview"],
    ["events", "/dashboard/events", CalendarDays, "My events"],
    ["wallet", "/dashboard/wallet", Wallet, "Wallet"],
  ];
  const manageLinks = [
    ["team", "/dashboard/team", Users, "Team"],
    ["scanner", scannerHref, QrCode, "Scanner"],
  ];
  const settingsLink = [
    "settings",
    "/dashboard/settings",
    Settings,
    "Settings",
  ];

  const initials = (account?.name || "")
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // compact = collapses to icons on tablet (desktop sidebar only)
  function renderItem([key, href, Icon, label], compact) {
    const layout = `${styles.item} ${compact ? styles.itemCompact : ""}`;
    const content = (
      <>
        <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
        <span className={compact ? styles.labelCompact : ""}>{label}</span>
      </>
    );

    // Scanner stays disabled until we know which event to open
    if (!href) {
      return (
        <button
          key={key}
          type="button"
          disabled
          className={`${layout} ${styles.itemDisabled}`}
          title={label}
        >
          {content}
        </button>
      );
    }

    return (
      <Link
        key={key}
        href={href}
        title={label}
        aria-current={active === key ? "page" : undefined}
        className={`${layout} ${active === key ? styles.itemActive : styles.itemIdle}`}
        onClick={() => setMobileOpen(false)}
      >
        {content}
      </Link>
    );
  }

  function renderContent(compact) {
    return (
      <>
        <nav className={styles.nav} aria-label="Dashboard">
          <div className={styles.group}>
            {mainLinks.map((link) => renderItem(link, compact))}
          </div>
          <div className={styles.divider} />
          <div className={styles.group}>
            {manageLinks.map((link) => renderItem(link, compact))}
          </div>
        </nav>

        <div className={styles.footer}>
          {renderItem(settingsLink, compact)}

          {account && (
            <div className={styles.profile} title={account.email}>
              <div className={styles.avatar}>
                {account.avatarUrl ? (
                  <img
                    className={styles.avatarImage}
                    src={account.avatarUrl}
                    alt=""
                  />
                ) : (
                  initials
                )}
                <span className={styles.onlineDot} />
              </div>
              <div
                className={
                  compact ? styles.profileText : "flex min-w-0 flex-col"
                }
              >
                <strong className={styles.profileName}>
                  {account.name
                    .split(/\s+/)
                    .map(
                      (name) =>
                        name.charAt(0).toLocaleUpperCase() + name.slice(1),
                    )
                    .join(" ")}
                </strong>
                <span className={styles.profileEmail}>{account.email}</span>
              </div>
            </div>
          )}

          <button
            type="button"
            className={styles.signOut}
            onClick={logout}
            disabled={signingOut}
            title="Sign out"
          >
            <LogOut size={16} aria-hidden="true" />
            <span className={compact ? styles.labelCompact : ""}>
              {signingOut ? "Signing out…" : "Sign out"}
            </span>
          </button>
        </div>
      </>
    );
  }

  function renderBrand(compact) {
    return (
      <Link
        className={styles.brand}
        href="/"
        onClick={() => setMobileOpen(false)}
      >
        <span className={styles.brandMark}>
          <Ticket size={17} aria-hidden="true" />
        </span>
        <span
          className={`${styles.brandName} ${compact ? styles.labelCompact : ""}`}
        >
          Tixora
        </span>
      </Link>
    );
  }

  return (
    <>
      <button
        className={styles.menuButton}
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open dashboard menu"
      >
        <Menu size={20} />
      </button>

      {mobileOpen && (
        <div
          className={styles.backdrop}
          onMouseDown={(event) =>
            event.target === event.currentTarget && setMobileOpen(false)
          }
        >
          <aside className={styles.drawer} aria-label="Dashboard menu">
            <div className={styles.drawerHeading}>
              {renderBrand(false)}
              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setMobileOpen(false)}
                aria-label="Close dashboard menu"
              >
                <X size={18} />
              </button>
            </div>
            {renderContent(false)}
          </aside>
        </div>
      )}

      <aside className={styles.aside}>
        <div className={styles.panel}>
          {renderBrand(true)}
          {renderContent(true)}
        </div>
      </aside>
    </>
  );
}
