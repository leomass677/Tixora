"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";

const styles = {
  page: "grid min-h-dvh bg-white min-[901px]:grid-cols-2",

  // Brand side (desktop only)
  art: "sticky top-0 hidden h-dvh flex-col justify-between bg-tixora-surface p-12 text-white min-[901px]:flex",
  brand: "text-[22px] font-extrabold tracking-[-1px]",
  shield:
    "mx-auto grid h-48 w-48 place-items-center rounded-[40px] bg-tixora-navy text-tixora-cream ring-1 ring-white/10",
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
  eye: "mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-lg border-0 bg-transparent text-[#656960]",
  error: "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700",
  submit:
    "mt-1 flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-0 bg-tixora-navy text-[15px] font-extrabold text-white active:scale-[0.99]",
  switch: "mt-5 text-center text-sm text-[#656960]",
};

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [adminDashboard, setAdminDashboard] = useState(false);

  useEffect(() => {
    async function checkSession() {
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data } = await supabase.auth.getSession();
        if (!data.session) return;
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.session.user.id)
          .maybeSingle();
        setSignedIn(true);
        setAdminDashboard(profile?.role === "admin");
      } catch {
        setSignedIn(false);
        setAdminDashboard(false);
      }
    }
    checkSession();
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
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
        throw new Error("This account is suspended.");
      }
      if (profile?.role !== "admin") {
        await supabase.auth.signOut();
        throw new Error("This account does not have admin access.");
      }

      router.replace("/admin");
    } catch (error) {
      setError(error.message || "Could not sign in.");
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
        <div className={styles.shield} aria-hidden="true">
          <ShieldCheck size={88} strokeWidth={1.2} />
        </div>
        <p className={styles.artTitle}>Tixora Control</p>
      </aside>

      <section className={styles.panel} aria-label="Admin log in">
        <div className={styles.topBar}>
          <Link className={styles.back} href="/">
            <ArrowLeft size={16} aria-hidden="true" /> Back to home
          </Link>
          <Link className={styles.mobileBrand} href="/">
            Tixora
          </Link>
        </div>

        <div className={styles.content}>
          <h1 className={styles.title}>Admin login</h1>
          <p className={styles.subtitle}>
            Restricted platform access. Admin accounts cannot be created from
            signup.
          </p>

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
                  placeholder="Admin email"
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
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <p className={styles.error} role="alert">
                {error}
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
              {loading ? "Signing in…" : "Open admin console"}
            </button>
          </form>

          {signedIn && (
            <p className={styles.switch}>
              <Link
                className="font-extrabold text-tixora-navy underline underline-offset-4"
                href={adminDashboard ? "/admin" : "/dashboard"}
              >
                Go to dashboard
              </Link>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
