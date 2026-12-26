"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2, X } from "lucide-react";

const styles = {
  page: "grid min-h-dvh bg-white min-[901px]:grid-cols-2",

  // Brand side (desktop only)
  art: "sticky top-0 hidden h-dvh flex-col justify-between bg-tixora-navy p-12 text-white min-[901px]:flex",
  brand: "text-[22px] font-extrabold tracking-[-1px]",
  ticket:
    "mx-auto w-full max-w-[320px] -rotate-3 overflow-hidden rounded-3xl bg-tixora-cream text-tixora-navy",
  ticketTop: "p-7",
  ticketTitle: "block text-[26px] font-extrabold leading-tight tracking-[-1px]",
  ticketText: "mt-2 block text-sm",
  ticketStub:
    "flex h-24 items-stretch gap-1.5 border-t-2 border-dashed border-tixora-navy/30 p-6",
  artTitle:
    "max-w-[380px] text-[34px] font-extrabold leading-[1.1] tracking-[-2px]",

  // Form side
  panel:
    "flex flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-10",
  topBar: "flex items-center justify-between",
  back: "inline-flex h-10 items-center gap-2 text-[13px] font-semibold text-[#656960] hover:text-tixora-ink",
  mobileBrand:
    "text-[20px] font-extrabold tracking-[-1px] text-tixora-navy min-[901px]:hidden",
  content:
    "mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-8",
  title: "text-[30px] font-extrabold tracking-[-1.5px] text-tixora-ink",
  subtitle: "mt-2 text-sm text-[#656960]",
  form: "mt-7 flex flex-col gap-4",
  field: "flex flex-col gap-2",
  label: "text-[13px] font-bold text-tixora-ink",
  inputBox:
    "flex h-[52px] items-center rounded-xl border border-[#e5e7e1] bg-white focus-within:border-tixora-teal focus-within:ring-4 focus-within:ring-tixora-teal/15",
  input:
    "h-full min-w-0 flex-1 rounded-xl border-0 bg-transparent px-4 text-base text-tixora-ink outline-none focus-visible:outline-none placeholder:text-[#8b9087]",
  prefix:
    "border-r border-[#e5e7e1] pl-4 pr-3 text-sm font-bold text-[#656960]",
  eye: "mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-lg border-0 bg-transparent text-[#656960]",
  hint: "text-xs text-[#777b74]",
  error: "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700",
  success: "rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800",
  submit:
    "mt-1 flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-0 bg-tixora-navy text-[15px] font-extrabold text-white active:scale-[0.99]",
  switch: "mt-5 text-center text-sm text-[#656960]",
  switchLink: "font-extrabold text-tixora-navy underline underline-offset-4",
  options: "flex flex-wrap items-center justify-between gap-2 text-[13px]",
  remember: "flex items-center gap-2 text-[#656960]",
  checkbox: "h-4 w-4 accent-tixora-navy",
  link: "border-0 bg-transparent py-1 font-bold text-tixora-navy",
  adminLink: "mt-3 text-center text-xs text-[#777b74]",
  backdrop:
    "fixed inset-0 z-[100] flex items-end justify-center bg-tixora-surface/50 backdrop-blur-sm sm:items-center sm:p-4",
  modal:
    "flex w-full max-w-[420px] flex-col gap-4 rounded-t-3xl bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-3xl",
  modalHeading: "flex items-center justify-between",
  modalTitle: "text-xl font-extrabold text-tixora-ink",
  close:
    "grid h-10 w-10 place-items-center rounded-full border-0 bg-[#f1f2ee] text-tixora-ink",
};

const barWidths = [
  "w-1",
  "w-2",
  "w-1",
  "w-3",
  "w-1",
  "w-1",
  "w-2",
  "w-3",
  "w-1",
  "w-2",
  "w-1",
  "w-3",
  "w-2",
  "w-1",
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStatus, setForgotStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!forgotOpen) return;
    const onKey = (event) => event.key === "Escape" && setForgotOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [forgotOpen]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      setError("Supabase is not configured yet.");
      setLoading(false);
      return;
    }
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signInWithPassword(
        { email, password },
      );
      if (authError) throw authError;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role,suspended")
        .eq("id", data.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (profile?.suspended) {
        await supabase.auth.signOut();
        throw new Error("This account has been suspended.");
      }
      if (profile?.role === "admin") {
        router.replace("/admin");
        router.refresh();
      } else if (profile?.role === "scanner") {
        const { data: assignment } = await supabase
          .from("event_staff")
          .select("event_id")
          .eq("profile_id", data.user.id)
          .limit(1)
          .maybeSingle();
        if (!assignment?.event_id)
          throw new Error(
            "No event has been assigned to this scanner account.",
          );
        router.replace(`/scanner/${assignment.event_id}`);
        router.refresh();
      } else {
        const next = new URLSearchParams(window.location.search).get("next");
        // Only allow paths on this site
        const isLocal = next && /^\/(?![\/\\])/.test(next);
        router.replace(isLocal ? next : "/dashboard");
        router.refresh();
      }
    } catch (error) {
      setError(error.message || "Could not sign in.");
    } finally {
      setLoading(false);
    }
  }

  async function sendReset(event) {
    event.preventDefault();
    setForgotStatus(null);
    if (!forgotEmail.trim()) return;
    setSending(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        forgotEmail.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
        },
      );
      if (resetError)
        setForgotStatus({ type: "error", text: resetError.message });
      else
        setForgotStatus({
          type: "success",
          text: "If an account exists for that email, a password reset link has been sent.",
        });
    } catch {
      setForgotStatus({
        type: "error",
        text: "Could not send the link. Check your connection and try again.",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <main className={styles.page}>
        <aside className={styles.art}>
          <Link className={styles.brand} href="/">
            Tixora
          </Link>
          <div className={styles.ticket} aria-hidden="true">
            <div className={styles.ticketTop}>
              <strong className={styles.ticketTitle}>Your next event</strong>
              <span className={styles.ticketText}>
                Sell tickets. Scan them at the door.
              </span>
            </div>
            <div className={styles.ticketStub}>
              {barWidths.map((width, index) => (
                <span key={index} className={`${width} bg-tixora-navy`} />
              ))}
            </div>
          </div>
          <p className={styles.artTitle}>From first ticket to last guest.</p>
        </aside>

        <section className={styles.panel} aria-label="Log in">
          <div className={styles.topBar}>
            <Link className={styles.back} href="/">
              <ArrowLeft size={16} aria-hidden="true" /> Back to home
            </Link>
            <Link className={styles.mobileBrand} href="/">
              Tixora
            </Link>
          </div>

          <div className={styles.content}>
            <h1 className={styles.title}>Welcome back</h1>
            <p className={styles.subtitle}>Log in to your Tixora account</p>

            <form className={styles.form} onSubmit={submit}>
              <label className={styles.field}>
                <span className={styles.label}>Email</span>
                <span className={styles.inputBox}>
                  <input
                    className={styles.input}
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                  />
                </span>
              </label>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="password">
                  Password
                </label>
                <div className={styles.inputBox}>
                  <input
                    id="password"
                    className={styles.input}
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    className={styles.eye}
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className={styles.options}>
                <label className={styles.remember}>
                  <input
                    className={styles.checkbox}
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  Remember me for 30 days
                </label>
                <button
                  type="button"
                  className={styles.link}
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotStatus(null);
                    setForgotOpen(true);
                  }}
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              )}

              <button
                className={styles.submit}
                type="submit"
                disabled={loading}
              >
                {loading && (
                  <Loader2
                    size={18}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                )}
                {loading ? "Signing in…" : "Log in"}
              </button>
            </form>

            <p className={styles.switch}>
              Don’t have an account?{" "}
              <Link className={styles.switchLink} href="/signup">
                Sign up
              </Link>
            </p>
            <p className={styles.adminLink}>
              <Link href="/admin/login">Admin login</Link>
            </p>
          </div>
        </section>
      </main>

      {forgotOpen && (
        <div
          className={styles.backdrop}
          onMouseDown={(event) =>
            event.target === event.currentTarget && setForgotOpen(false)
          }
        >
          <form
            className={styles.modal}
            onSubmit={sendReset}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-title"
          >
            <div className={styles.modalHeading}>
              <h2 id="reset-title" className={styles.modalTitle}>
                Reset password
              </h2>
              <button
                type="button"
                className={styles.close}
                onClick={() => setForgotOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <label className={styles.field}>
              <span className={styles.label}>Email address</span>
              <span className={styles.inputBox}>
                <input
                  className={styles.input}
                  type="email"
                  required
                  autoFocus
                  value={forgotEmail}
                  onChange={(event) => setForgotEmail(event.target.value)}
                  placeholder="you@example.com"
                />
              </span>
            </label>
            {forgotStatus && (
              <p className={styles[forgotStatus.type]} role="status">
                {forgotStatus.text}
              </p>
            )}
            <button className={styles.submit} type="submit" disabled={sending}>
              {sending && (
                <Loader2
                  size={18}
                  className="animate-spin"
                  aria-hidden="true"
                />
              )}
              {sending ? "Sending…" : "Send reset link"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
