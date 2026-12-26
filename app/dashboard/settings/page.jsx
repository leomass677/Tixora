"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Check,
  CircleAlert,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Save,
} from "lucide-react";
import DashboardSidebar from "@/components/DashboardSidebar";

const styles = {
  shell:
    "min-h-dvh bg-[#f7f8f5] min-[641px]:grid min-[641px]:grid-cols-[72px_minmax(0,1fr)] min-[901px]:grid-cols-[240px_minmax(0,1fr)]",
  main: "min-w-0 px-4 pb-10 pt-20 min-[641px]:px-8 min-[641px]:pt-8",
  content: "w-full max-w-[680px]",
  eyebrow: "text-xs text-[#777b74]",
  h1: "text-[28px] font-extrabold tracking-[-1.5px]",
  card: "mt-5 overflow-hidden rounded-2xl bg-white ring-1 ring-tixora-surface/5",
  cardHead:
    "flex items-center justify-between gap-3 border-b border-tixora-surface/5 px-5 py-4",
  h2: "text-lg font-extrabold",
  sub: "mt-0.5 text-xs text-[#777b74]",
  editButton:
    "inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border-0 bg-tixora-navy px-4 text-[13px] font-bold text-white",

  viewRow:
    "flex items-center gap-4 border-b border-tixora-surface/5 px-5 py-4 last:border-b-0",
  icon: "grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-tixora-teal/10 text-tixora-teal",
  viewLabel: "block text-xs text-[#777b74]",
  viewValue: "mt-0.5 block break-all text-sm font-bold text-tixora-ink",

  form: "flex flex-col gap-4 p-5",
  field: "flex flex-col gap-2 text-[13px] font-bold text-tixora-ink",
  input:
    "h-[52px] w-full rounded-xl border border-[#e5e7e1] bg-white px-4 text-base font-normal outline-none focus:border-tixora-teal focus:ring-4 focus:ring-tixora-teal/15",
  actions: "flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end",
  cancel:
    "h-12 rounded-xl border border-[#e8e8e3] bg-white px-5 text-[13px] font-bold text-tixora-ink",
  save: "inline-flex h-12 items-center justify-center gap-2 rounded-xl border-0 bg-tixora-navy px-5 text-[13px] font-bold text-white",

  message:
    "mt-5 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold",
  success: "bg-green-50 text-green-800",
  error: "bg-red-50 text-red-700",
};

const fields = [
  {
    key: "name",
    label: "Organization name",
    type: "text",
    Icon: Building2,
    required: true,
  },
  { key: "email", label: "Support email", type: "email", Icon: Mail },
  { key: "phone", label: "Support phone", type: "tel", Icon: Phone },
];

const empty = { name: "", email: "", phone: "" };

const hasSupabase = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
);

export default function SettingsPage() {
  const [organization, setOrganization] = useState(empty); // saved values
  const [draft, setDraft] = useState(empty); // values being edited
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    async function load() {
      let values = empty;
      try {
        values = {
          ...empty,
          ...JSON.parse(localStorage.getItem("tixora-settings") || "{}"),
        };
      } catch {}

      try {
        if (hasSupabase) {
          const { createClient } = await import("@/lib/supabase/client");
          const supabase = createClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (user) {
            const [org, profile] = await Promise.all([
              supabase
                .from("organizations")
                .select("name")
                .eq("owner_id", user.id)
                .maybeSingle(),
              supabase
                .from("profiles")
                .select("phone")
                .eq("id", user.id)
                .maybeSingle(),
            ]);
            if (org.error || profile.error) throw org.error || profile.error;
            values = {
              ...values,
              name: org.data?.name || values.name,
              phone: profile.data?.phone || values.phone,
            };
          }
        }
      } catch {
        setStatus({
          type: "error",
          text: "Could not load your latest settings. Refresh to try again.",
        });
      }
      setOrganization(values);
      setLoading(false);
    }
    load();
  }, []);

  function startEditing() {
    setDraft(organization);
    setStatus(null);
    setEditing(true);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setStatus(null);
    const values = {
      name: draft.name.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
    };
    try {
      if (!values.name) throw new Error("Enter an organization name.");
      if (hasSupabase) {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Your session has ended. Log in again.");

        const { data: existing, error: findError } = await supabase
          .from("organizations")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();
        if (findError) throw findError;

        const query = existing
          ? supabase
              .from("organizations")
              .update({ name: values.name })
              .eq("id", existing.id)
          : supabase
              .from("organizations")
              .insert({ owner_id: user.id, name: values.name });
        const { error: orgError } = await query.select("id").single();
        if (orgError) throw orgError;

        const { error: profileError } = await supabase
          .from("profiles")
          .update({ phone: values.phone })
          .eq("id", user.id)
          .select("id")
          .single();
        if (profileError) throw profileError;
      }
      localStorage.setItem("tixora-settings", JSON.stringify(values));
      setOrganization(values);
      setEditing(false);
      setStatus({ type: "success", text: "Organization settings saved." });
    } catch (error) {
      setStatus({
        type: "error",
        text: error.message || "Could not save your settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.shell}>
      <DashboardSidebar active="settings" />
      <main className={styles.main}>
        <div className={styles.content}>
          <span className={styles.eyebrow}>Account preferences</span>
          <h1 className={styles.h1}>Settings</h1>

          {status && (
            <p
              className={`${styles.message} ${styles[status.type]}`}
              role="status"
            >
              {status.type === "success" ? (
                <Check size={16} />
              ) : (
                <CircleAlert size={16} />
              )}
              {status.text}
            </p>
          )}

          <section className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h2 className={styles.h2}>Organization profile</h2>
                <p className={styles.sub}>Public organizer information</p>
              </div>
              {!editing && !loading && (
                <button
                  type="button"
                  className={styles.editButton}
                  onClick={startEditing}
                >
                  <Pencil size={15} aria-hidden="true" /> Edit
                </button>
              )}
            </div>

            {loading ? (
              <div
                className="grid place-items-center py-14 text-tixora-teal"
                role="status"
              >
                <Loader2 size={24} className="animate-spin" />
                <span className="sr-only">Loading settings</span>
              </div>
            ) : editing ? (
              <form className={styles.form} onSubmit={save}>
                {fields.map(({ key, label, type, required }) => (
                  <label className={styles.field} key={key}>
                    {label}
                    <input
                      className={styles.input}
                      type={type}
                      required={required}
                      autoFocus={key === "name"}
                      value={draft[key]}
                      onChange={(e) =>
                        setDraft({ ...draft, [key]: e.target.value })
                      }
                    />
                  </label>
                ))}
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.cancel}
                    disabled={saving}
                    onClick={() => {
                      setEditing(false);
                      setStatus(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={styles.save}
                    disabled={saving}
                  >
                    {saving ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Save size={16} />
                    )}
                    {saving ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            ) : (
              fields.map(({ key, label, Icon }) => (
                <div className={styles.viewRow} key={key}>
                  <span className={styles.icon}>
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <span className={styles.viewLabel}>{label}</span>
                    <strong className={styles.viewValue}>
                      {organization[key] || "Not set"}
                    </strong>
                  </div>
                </div>
              ))
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
