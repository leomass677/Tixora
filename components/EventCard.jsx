import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, ShieldCheck } from "lucide-react";

const styles = {
  card: "flex h-full min-w-0 flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-tixora-surface/[0.07] transition hover:shadow-[0_10px_30px_rgba(14,17,22,0.06)]",
  imageLink: "relative block aspect-[4/3] overflow-hidden bg-[#eef0ec]",
  image: "h-full w-full object-cover",
  date: "absolute left-3 top-3 flex h-14 w-14 flex-col items-center justify-center rounded-xl bg-white/95 text-tixora-navy",
  day: "text-[19px] font-extrabold leading-none",
  month: "mt-1 text-[11px] font-semibold",
  verified:
    "absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-[#3d737d]",

  body: "flex flex-1 flex-col p-4",
  category: "text-[12px] font-bold text-tixora-teal",
  title:
    "mt-1 line-clamp-2 text-[17px] font-extrabold leading-snug tracking-[-0.5px] text-tixora-ink hover:text-tixora-navy",
  info: "mt-3 flex flex-col gap-2 text-[13px] text-[#656960]",
  infoRow: "flex min-w-0 items-center gap-2",
  icon: "shrink-0 text-tixora-teal",

  footer: "mt-auto pt-4",
  priceRow:
    "flex items-center justify-between gap-3 border-t border-tixora-surface/[0.07] pt-4",
  priceLabel: "flex flex-col text-[11px] text-[#777b74]",
  price: "text-[17px] font-extrabold text-tixora-ink",
  button:
    "inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-tixora-navy px-4 text-[13px] font-bold text-white hover:opacity-90",
};

export default function EventCard({ event }) {
  // event.date looks like "Dec 26 ..."
  const [month, day] = event.date.split(" ");
  const eventHref = `/events/${event.id}`;
  const isFree = Number(event.price) === 0;

  return (
    <article className={styles.card}>
      <Link
        className={styles.imageLink}
        href={eventHref}
        aria-label={`View ${event.title}`}
      >
        <img className={styles.image} src={event.image} alt="" loading="lazy" />
        <span className={styles.date}>
          <strong className={styles.day}>{day?.replace(",", "")}</strong>
          <small className={styles.month}>{month}</small>
        </span>
        {event.badge && (
          <span
            className={styles.verified}
            title="Email and phone verified, matching bank details, no serious reports, and approved event"
          >
            <ShieldCheck size={13} aria-hidden="true" /> Verified
          </span>
        )}
      </Link>

      <div className={styles.body}>
        <span className={styles.category}>{event.category}</span>
        <Link className={styles.title} href={eventHref}>
          {event.title}
        </Link>

        <div className={styles.info}>
          <div className={styles.infoRow}>
            <CalendarDays
              size={15}
              className={styles.icon}
              aria-hidden="true"
            />
            <span className="truncate">
              {event.date}, {event.time}
            </span>
          </div>
          <div className={styles.infoRow}>
            <MapPin size={15} className={styles.icon} aria-hidden="true" />
            <span className="truncate">{event.venue}</span>
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.priceRow}>
            <span className={styles.priceLabel}>
              {!isFree && "From"}
              <strong className={styles.price}>
                {isFree ? "Free" : `₦${event.price.toLocaleString()}`}
              </strong>
            </span>
            <Link className={styles.button} href={`/checkout/${event.id}`}>
              Get tickets <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
