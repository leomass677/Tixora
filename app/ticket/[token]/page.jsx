"use client";

import { use } from "react";
import { useEffect, useState } from "react";
import { CalendarDays, MapPin } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import Header from "@/components/Header";

export default function TicketPage({ params }) {
  const { token } = use(params);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [databaseOrder, setDatabaseOrder] = useState(null);
  const key = `tixora-ticket-${token}`;
  let order = null;
  if (typeof window !== "undefined") {
    try {
      order = JSON.parse(localStorage.getItem(key) || "null");
    } catch {}
  }
  useEffect(() => {
    async function loadTicket() {
      if (
        !process.env.NEXT_PUBLIC_SUPABASE_URL ||
        !(
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        )
      )
        return;
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data } = await supabase.rpc("get_free_ticket", {
          p_access_token: token,
        });
        if (data?.[0]) setDatabaseOrder(data[0]);
      } catch {}
    }
    loadTicket();
  }, [token]);
  const displayOrder = databaseOrder
    ? {
        eventTitle: databaseOrder.event_title,
        quantity: databaseOrder.quantity,
        buyerName: databaseOrder.buyer_name,
      }
    : order;
  return (
    <>
      <Header />
      <main className="ticket-page">
        <h1>My tickets</h1>
        <div className="ticket-card">
          <div className="ticket-card-main">
            <span className="eyebrow">Admit {displayOrder?.quantity || 1}</span>
            <h2>
              {displayOrder?.eventTitle ||
                displayOrder?.event_title ||
                "Ticket details unavailable"}
            </h2>
            <div className="ticket-details">
              <span>
                <CalendarDays size={16} /> Ticket delivered by email
              </span>
              <span>
                <MapPin size={16} /> See event details
              </span>
            </div>
            <div className="ticket-holder">
              <small>TICKET HOLDER</small>
              <strong>
                {displayOrder?.buyerName || displayOrder?.buyer_name || "Guest"}
              </strong>
            </div>
          </div>
          <div className="ticket-qr">
            <div className="qr-placeholder">
              <QRCodeCanvas value={token} size={130} level="M" />
            </div>
            <span>{token}</span>
          </div>
        </div>
        <form
          className="checkout-form"
          onSubmit={async (event) => {
            event.preventDefault();
            await fetch("/api/tickets/recover", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: recoveryEmail }),
            });
            setRecoveryMessage(
              "If an order exists for that email, ticket links have been sent.",
            );
          }}
        >
          <h2>Lost your ticket?</h2>
          <label>
            Email used at checkout
            <input
              type="email"
              required
              value={recoveryEmail}
              onChange={(event) => setRecoveryEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <button className="pay-button" type="submit">
            Recover tickets
          </button>
          {recoveryMessage && <p className="safe-note">{recoveryMessage}</p>}
        </form>
      </main>
    </>
  );
}
