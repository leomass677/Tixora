"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  Compass,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

const styles = {
  header:
    "sticky top-0 z-50 border-b border-tixora-surface/5 bg-white/90 backdrop-blur-md",
  wrap: "mx-auto flex h-[72px] w-full max-w-[1168px] items-center justify-between px-4 sm:px-6 min-[901px]:grid min-[901px]:grid-cols-[1fr_auto_1fr]",
  logo: "justify-self-start text-[21px] font-extrabold tracking-[-1px] text-tixora-ink",

  nav: "flex items-center gap-1 max-[901px]:hidden",
  navLink: "flex h-10 items-center rounded-full px-4 text-[13px] font-semibold",
  navIdle:
    "text-[#656960] hover:bg-tixora-surface/[0.04] hover:text-tixora-ink",
  navActive: "bg-tixora-teal/12 text-tixora-navy",

  actions: "flex items-center gap-2 justify-self-end",
  loginLink:
    "flex h-10 items-center rounded-full px-4 text-[13px] font-semibold text-tixora-ink hover:bg-tixora-surface/[0.04] max-[901px]:hidden",
  cta: "flex h-10 items-center rounded-full bg-tixora-navy px-5 text-[13px] font-bold text-white hover:opacity-90 max-[901px]:hidden",
  placeholder:
    "h-10 w-24 animate-pulse rounded-full bg-tixora-surface/5 max-[901px]:hidden",
  menuButton:
    "hidden h-11 w-11 place-items-center rounded-xl border-0 bg-tixora-surface/[0.04] text-tixora-ink max-[901px]:grid",

  // Full-screen mobile menu
  menu: "fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-tixora-navy px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white min-[901px]:hidden",
  menuTop: "flex h-[72px] shrink-0 items-center justify-between",
  menuLogo: "text-[21px] font-extrabold tracking-[-1px] text-white",
  closeButton:
    "grid h-11 w-11 place-items-center rounded-xl border-0 bg-white/10 text-white",
  user: "mt-2 flex items-center gap-3 rounded-2xl bg-white/5 p-3",
  avatar:
    "grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tixora-cream text-sm font-extrabold text-tixora-navy",
  userName: "truncate text-[15px] font-extrabold",
  links: "mt-4 flex flex-col gap-1.5",
  divider: "my-2 h-px bg-white/10",
  menuLink:
    "flex h-[52px] shrink-0 items-center gap-3 rounded-xl px-4 text-[15px] font-semibold",
  menuIdle: "text-white/70 hover:bg-white/5 hover:text-white",
  menuActive: "bg-white/10 text-white [&>svg]:text-tixora-cream",
  menuFooter: "mt-auto flex shrink-0 flex-col gap-2 pt-6",
  primary:
    "flex h-14 w-full items-center justify-center rounded-2xl bg-tixora-cream text-[15px] font-extrabold text-tixora-navy",
  secondary:
    "flex h-12 w-full items-center justify-center rounded-2xl text-[14px] font-semibold text-white/80 hover:bg-white/5",
  signOut:
    "flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-0 bg-white/5 text-[14px] font-semibold text-red-300",
};

export default function Header() {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [role, setRole] = useState("");
  const [profileName, setProfileName] = useState("");
  const pathname = usePathname();

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        setSignedIn(Boolean(data.session));
        if (!data.session) return;
        const { data: profile } = await supabase
          .from("profiles")
          .select("role,full_name")
          .eq("id", data.session.user.id)
          .maybeSingle();
        if (!active) return;
        setRole(profile?.role || "");
        setProfileName(
          profile?.full_name ||
            data.session.user.email?.split("@")[0] ||
            "User",
        );
      } catch {
        if (active) setSignedIn(false);
      } finally {
        if (active) setReady(true);
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, []);

  // Close the menu after navigating
  useEffect(() => setOpen(false), [pathname]);

  // While the menu is open: lock page scroll and allow Escape to close
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function logout() {
    await fetch("/auth/logout", { method: "POST", cache: "no-store" }).catch(
      () => {},
    );
    const { createClient } = await import("@/lib/supabase/client");
    await createClient()
      .auth.signOut()
      .catch(() => {});
    setOpen(false);
    window.location.assign("/login");
  }

  const dashboardHref = role === "admin" ? "/admin" : "/dashboard";
  const navLinks = [
    ["/", "Discover", Compass, pathname === "/"],
    [
      "/events",
      "Events",
      CalendarDays,
      pathname.startsWith("/events") || pathname.startsWith("/checkout"),
    ],
    ["/journal", "Journal", BookOpen, pathname.startsWith("/journal")],
  ];
  const accountLinks = [
    [
      dashboardHref,
      "Dashboard",
      LayoutDashboard,
      pathname === dashboardHref || pathname.startsWith("/scanner"),
    ],
    [
      "/dashboard/wallet",
      "Wallet",
      CreditCard,
      pathname.startsWith("/dashboard/wallet"),
    ],
    [
      "/dashboard/settings",
      "Settings",
      Settings,
      pathname.startsWith("/dashboard/settings"),
    ],
  ];

  function renderMenuLink([href, label, Icon, isActive]) {
    return (
      <Link
        key={label}
        href={href}
        aria-current={isActive ? "page" : undefined}
        className={`${styles.menuLink} ${isActive ? styles.menuActive : styles.menuIdle}`}
        onClick={() => setOpen(false)}
      >
        <Icon size={19} aria-hidden="true" />
        {label}
      </Link>
    );
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.wrap}>
          <Link className={styles.logo} href="/" aria-label="Tixora home">
            Tixora
          </Link>
          <nav className={styles.nav}>
            {navLinks.map(([href, label, , isActive]) => (
              <Link
                key={label}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`${styles.navLink} ${isActive ? styles.navActive : styles.navIdle}`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className={styles.actions}>
            {!ready ? (
              <span className={styles.placeholder} />
            ) : signedIn ? (
              <Link className={styles.cta} href={dashboardHref}>
                Dashboard
              </Link>
            ) : (
              <>
                <Link className={styles.loginLink} href="/login">
                  Log in
                </Link>
                <Link className={styles.cta} href="/signup">
                  Sign up
                </Link>
              </>
            )}
            <button
              type="button"
              className={styles.menuButton}
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Outside <header> so its backdrop blur doesn't trap the fixed menu */}
      {open && (
        <div
          className={styles.menu}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className={styles.menuTop}>
            <Link
              className={styles.menuLogo}
              href="/"
              onClick={() => setOpen(false)}
            >
              Tixora
            </Link>
            <button
              type="button"
              className={styles.closeButton}
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <X size={22} />
            </button>
          </div>

          {signedIn && (
            <div className={styles.user}>
              <span className={styles.avatar}>
                {profileName.slice(0, 1).toUpperCase()}
              </span>
              <strong className={styles.userName}>{profileName}</strong>
            </div>
          )}

          <nav className={styles.links}>
            {navLinks.map(renderMenuLink)}
            {signedIn && (
              <>
                <div className={styles.divider} />
                {accountLinks.map(renderMenuLink)}
              </>
            )}
          </nav>

          <div className={styles.menuFooter}>
            {signedIn ? (
              <button type="button" className={styles.signOut} onClick={logout}>
                <LogOut size={18} aria-hidden="true" /> Sign out
              </button>
            ) : (
              <>
                <Link
                  className={styles.primary}
                  href="/signup"
                  onClick={() => setOpen(false)}
                >
                  Create account
                </Link>
                <Link
                  className={styles.secondary}
                  href="/login"
                  onClick={() => setOpen(false)}
                >
                  Log in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
