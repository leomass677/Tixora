import Header from "@/components/Header";
import Link from "next/link";
import { ArrowRight, CreditCard, Info } from "lucide-react";

export const metadata = {
  title: "Tixora Journal",
  description: "Event hosting tips, ticketing insights, and Tixora updates.",
};

const articles = [
  {
    slug: "host-a-memorable-first-event",
    image:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85",
    category: "Event hosting",
    title: "How to host a memorable first event",
    excerpt:
      "A practical guide to planning, promotion and creating a great guest experience.",
  },
  {
    slug: "build-trust-before-tickets-open",
    image:
      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=85",
    category: "Trust",
    title: "Build trust before ticket sales open",
    excerpt:
      "Simple steps that help more people confidently buy from your event page.",
  },
  {
    slug: "make-check-in-effortless",
    image:
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=85",
    category: "Operations",
    title: "Make check-in effortless",
    excerpt:
      "Tips for faster queues, better staff coordination and smoother event entry.",
  },
];

export default function JournalPage() {
  return (
    <>
      <Header />

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6">
        {/* Centered heading */}
        <div className="mb-8 text-center">
          <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-tixora-navy/50">
            TIXORA JOURNAL
          </span>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-tixora-navy sm:text-4xl">
            Insights &amp; updates
          </h1>
        </div>

        {/* Production / Paystack notice */}
        <div className="mx-auto mb-8 flex max-w-2xl items-start gap-3 rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-left text-amber-900">
          <CreditCard
            size={18}
            className="mt-0.5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <div className="text-xs leading-5 sm:text-[13px]">
            <strong className="block font-extrabold text-amber-950">
              Payments &amp; Paystack testing coming soon
            </strong>
            <span className="text-amber-900/80">
              Tixora is still under production. Online payments and Paystack
              testing will not be added yet, they are coming soon.
            </span>
          </div>
        </div>

        {/* 3-column consistent card grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <Link
              key={article.slug}
              href={`/journal/${article.slug}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-tixora-navy/10 bg-white transition-colors hover:border-tixora-navy/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tixora-navy"
            >
              {/* Image */}
              <div className="aspect-[16/10] w-full overflow-hidden bg-tixora-navy/5">
                <img
                  src={article.image}
                  alt={article.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              {/* Body */}
              <div className="flex flex-1 flex-col p-4">
                <h3 className="text-[17px] font-extrabold leading-snug tracking-tight text-tixora-navy sm:text-[19px]">
                  {article.title}
                </h3>
                <p className="mt-1.5 text-xs leading-5 text-tixora-navy/60 sm:text-[13px]">
                  {article.excerpt}
                </p>

                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-bold text-tixora-navy/70 transition-colors group-hover:text-tixora-navy">
                  Read more <ArrowRight size={14} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Small footer note */}
        <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-[11px] font-medium text-tixora-navy/45">
          <Info size={13} aria-hidden="true" />
          Tixora is currently in production — payment integration &amp; Paystack
          testing will be added soon.
        </p>
      </main>
    </>
  );
}
