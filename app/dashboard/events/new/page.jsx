"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, Loader2, X } from "lucide-react";
import DashboardSidebar from "@/components/DashboardSidebar";
import { setStock } from "@/lib/ticketStock";

const styles = {
  shell:
    "min-h-dvh bg-[#f7f8f5] min-[641px]:grid min-[641px]:grid-cols-[72px_minmax(0,1fr)] min-[901px]:grid-cols-[240px_minmax(0,1fr)]",
  main: "min-w-0 px-4 pb-10 pt-20 min-[641px]:px-8 min-[641px]:pt-7",
  back: "inline-flex items-center gap-2 text-xs font-bold text-[#656960]",
  h1: "mt-3 text-[28px] font-extrabold tracking-[-1.5px]",
  form: "mt-5 flex w-full max-w-[760px] flex-col gap-4",
  card: "grid gap-4 rounded-2xl bg-white p-5 ring-1 ring-tixora-surface/5 sm:grid-cols-2",
  cardTitle: "text-lg font-extrabold sm:col-span-2",
  field: "flex min-w-0 flex-col gap-2 text-[13px] font-bold text-tixora-ink",
  wide: "sm:col-span-2",
  input:
    "h-[52px] w-full min-w-0 rounded-xl border border-[#e5e7e1] bg-white px-4 text-base font-normal outline-none focus:border-tixora-teal focus:ring-4 focus:ring-tixora-teal/15",
  textarea: "min-h-32 py-3",
  drop: "flex h-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#d5d9d1] bg-[#f9faf8] text-sm font-bold text-tixora-teal focus-within:border-tixora-teal sm:col-span-2",
  hint: "text-xs font-normal text-[#777b74]",
  preview: "relative overflow-hidden rounded-xl sm:col-span-2",
  previewImage: "aspect-[16/7] w-full object-cover",
  remove:
    "absolute right-3 top-3 inline-flex h-9 items-center gap-1.5 rounded-full border-0 bg-white px-3 text-xs font-bold",
  error: "rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700",
  submit:
    "flex h-14 w-full items-center justify-center gap-2 rounded-2xl border-0 bg-tixora-navy text-[15px] font-extrabold text-white sm:w-auto sm:self-start sm:px-8",
};

const hasSupabase = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  );

const normalize = (text) =>
  String(text || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

export default function NewEventPage() {
  const router = useRouter();
  const [category, setCategory] = useState("Music");
  const [totalTickets, setTotalTickets] = useState(500);
  const [banner, setBanner] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  function handleBanner(event) {
    const file = event.target.files?.[0];
    event.target.value = ""; // lets the same file be picked again
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return setMessage("Please choose an image file.");
    if (file.size > 2 * 1024 * 1024)
      return setMessage("Banner image must be 2 MB or smaller.");
    setMessage("");
    const reader = new FileReader();
    reader.onload = () => setBanner(String(reader.result));
    reader.readAsDataURL(file);
  }

  async function publish(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name) => String(form.get(name) || "").trim();
    const title = value("title") || "Untitled event";
    const startsAt = value("startsAt");
    const endsAt = value("endsAt");
    if (new Date(endsAt) <= new Date(startsAt)) {
      return setMessage("The end time must be after the start time.");
    }

    setMessage("");
    setSaving(true);
    const id =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || `event-${Date.now()}`;
    const draft = {
      id,
      title,
      description: value("description"),
      category:
        category === "Other" ? value("customCategory") || "Other" : category,
      venue: value("venue"),
      city: value("city"),
      banner,
      status: "published",
      price: 0,
      startsAt,
      endsAt,
      createdAt: new Date().toISOString(),
    };

    try {
      if (hasSupabase()) {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Please log in again.");

        const { data: existing } = await supabase
          .from("events")
          .select("title")
          .neq("status", "cancelled");
        if (
          (existing || []).some(
            (item) => normalize(item.title) === normalize(title),
          )
        ) {
          throw new Error(
            `An event named "${title}" already exists. Choose a different title.`,
          );
        }

        let { data: organization } = await supabase
          .from("organizations")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();
        if (!organization) {
          const settings = JSON.parse(
            localStorage.getItem("tixora-settings") || "{}",
          );
          const { data, error } = await supabase
            .from("organizations")
            .insert({
              owner_id: user.id,
              name: settings.name || "My Organization",
            })
            .select("id")
            .single();
          if (error) throw error;
          organization = data;
        }

        const { data: created, error: eventError } = await supabase
          .from("events")
          .insert({
            organization_id: organization.id,
            slug: `${id}-${crypto.randomUUID().slice(0, 8)}`,
            title,
            description: draft.description,
            category: draft.category,
            venue: draft.venue || "Venue to be confirmed",
            city: draft.city,
            starts_at: new Date(startsAt).toISOString(),
            ends_at: new Date(endsAt).toISOString(),
            banner_url: banner || null,
            status: "published",
          })
          .select("id")
          .single();
        if (eventError) throw eventError;

        const quantity = Math.max(0, Number(totalTickets));
        const { error: tierError } = await supabase
          .from("ticket_tiers")
          .insert({
            event_id: created.id,
            name: "General Admission",
            price: 0,
            total_quantity: quantity,
            available_quantity: quantity,
          });
        if (tierError) throw tierError;
      }

      if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        const saved = JSON.parse(
          localStorage.getItem("tixora-created-events") || "[]",
        );
        localStorage.setItem(
          "tixora-created-events",
          JSON.stringify([...saved, draft]),
        );
      }
      setStock(id, Math.max(0, Number(totalTickets)));
      router.push("/dashboard/events");
    } catch (error) {
      setMessage(error.message || "Could not publish the event.");
      setSaving(false);
    }
  }

  const input = styles.input;

  return (
    <div className={styles.shell}>
      <DashboardSidebar active="events" />
      <main className={styles.main}>
        <Link className={styles.back} href="/dashboard/events">
          <ArrowLeft size={16} /> My events
        </Link>
        <h1 className={styles.h1}>Create an event</h1>

        <form className={styles.form} onSubmit={publish}>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Event details</h2>
            {banner ? (
              <div className={styles.preview}>
                <img
                  className={styles.previewImage}
                  src={banner}
                  alt="Event banner preview"
                />
                <button
                  type="button"
                  className={styles.remove}
                  onClick={() => setBanner("")}
                >
                  <X size={14} /> Remove
                </button>
              </div>
            ) : (
              <label className={styles.drop}>
                <ImagePlus size={28} />
                Upload event banner
                <span className={styles.hint}>
                  PNG, JPG or WebP, up to 2 MB
                </span>
                <input
                  className="sr-only"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleBanner}
                />
              </label>
            )}
            <label className={`${styles.field} ${styles.wide}`}>
              Event title
              <input
                className={input}
                name="title"
                required
                placeholder="Give your event a clear name"
              />
            </label>
            <label className={`${styles.field} ${styles.wide}`}>
              Description
              <textarea
                className={`${input} ${styles.textarea} h-auto`}
                name="description"
                placeholder="Tell people what to expect"
              />
            </label>
            <label className={styles.field}>
              Category
              <select
                className={input}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {["Music", "Tech", "Fashion", "Food", "Business", "Other"].map(
                  (option) => (
                    <option key={option}>{option}</option>
                  ),
                )}
              </select>
            </label>
            {category === "Other" && (
              <label className={styles.field}>
                Custom category
                <input
                  className={input}
                  name="customCategory"
                  placeholder="Enter a category"
                />
              </label>
            )}
          </section>

          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Date and place</h2>
            <label className={styles.field}>
              Starts at
              <input
                className={input}
                name="startsAt"
                type="datetime-local"
                required
              />
            </label>
            <label className={styles.field}>
              Ends at
              <input
                className={input}
                name="endsAt"
                type="datetime-local"
                required
              />
            </label>
            <label className={styles.field}>
              Venue
              <input
                className={input}
                name="venue"
                placeholder="Venue or address"
              />
            </label>
            <label className={styles.field}>
              City
              <input className={input} name="city" placeholder="Lagos" />
            </label>
          </section>

          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Tickets</h2>
            <label className={styles.field}>
              Total tickets available
              <input
                className={input}
                type="number"
                min="1"
                value={totalTickets}
                onChange={(e) => setTotalTickets(e.target.value)}
                required
              />
              <span className={styles.hint}>
                Demo events publish immediately. Tickets are free.
              </span>
            </label>
          </section>

          {message && (
            <p className={styles.error} role="alert">
              {message}
            </p>
          )}
          <button className={styles.submit} type="submit" disabled={saving}>
            {saving && <Loader2 size={18} className="animate-spin" />}
            {saving ? "Publishing…" : "Publish demo event"}
          </button>
        </form>
      </main>
    </div>
  );
}
