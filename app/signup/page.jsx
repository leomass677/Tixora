"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";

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

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'error' | 'success', text }

  async function submit(event) {
    event.preventDefault();
    setStatus(null);
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      setStatus({ type: "error", text: "Supabase is not configured yet." });
      return;
    }
    setLoading(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name, phone },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) setStatus({ type: "error", text: error.message });
      else if (data.session) router.push("/dashboard");
      else
        setStatus({
          type: "success",
          text: "Account created. Check your email to confirm your account.",
        });
    } catch {
      setStatus({
        type: "error",
        text: "Could not create your account. Check your connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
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

      <section className={styles.panel} aria-label="Create account">
        <div className={styles.topBar}>
          <Link className={styles.back} href="/">
            <ArrowLeft size={16} aria-hidden="true" /> Back to home
          </Link>
          <Link className={styles.mobileBrand} href="/">
            Tixora
          </Link>
        </div>

        <div className={styles.content}>
          <h1 className={styles.title}>Create account</h1>
          <p className={styles.subtitle}>Start hosting memorable events</p>

          <form className={styles.form} onSubmit={submit}>
            <label className={styles.field}>
              <span className={styles.label}>Full name</span>
              <span className={styles.inputBox}>
                <input
                  className={styles.input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                  placeholder="Enter your full name"
                />
              </span>
            </label>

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

            <label className={styles.field}>
              <span className={styles.label}>Phone number</span>
              <span className={styles.inputBox}>
                <span className={styles.prefix}>+234</span>
                <input
                  className={styles.input}
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  autoComplete="tel-national"
                  placeholder="801 234 5678"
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
                  minLength={8}
                  autoComplete="new-password"
                  aria-describedby="password-hint"
                  placeholder="Create a strong password"
                />
                <button
                  type="button"
                  className={styles.eye}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <span id="password-hint" className={styles.hint}>
                Use at least 8 characters.
              </span>
            </div>

            {status && (
              <p
                className={styles[status.type]}
                role={status.type === "error" ? "alert" : "status"}
              >
                {status.text}
              </p>
            )}

            <button className={styles.submit} type="submit" disabled={loading}>
              {loading && (
                <Loader2
                  size={18}
                  className="animate-spin"
                  aria-hidden="true"
                />
              )}
              {loading ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className={styles.switch}>
            Already have an account?{" "}
            <Link className={styles.switchLink} href="/login">
              Log in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
