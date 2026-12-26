"use client";

import { useEffect, useState } from "react";
import { use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShieldCheck,
} from "lucide-react";
import Header from "@/components/Header";
import { createHold, consumeHold, releaseHold } from "@/lib/ticketStock";

export default function CheckoutPage({ params }) {
  const [paid, setPaid] = useState(false);
  const [paidToken, setPaidToken] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [method, setMethod] = useState("card");
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerGender, setBuyerGender] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [loading, setLoading] = useState(false);
  const [holdId, setHoldId] = useState("");
  const [holdExpiresAt, setHoldExpiresAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [tierId, setTierId] = useState("");
  const [eventUnavailable, setEventUnavailable] = useState(false);
  const { id } = use(params);
  const [databaseEvent, setDatabaseEvent] = useState(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [availableQuantity, setAvailableQuantity] = useState(0);
  useEffect(() => {
    async function loadTier() {
      if (
        !process.env.NEXT_PUBLIC_SUPABASE_URL ||
        !(
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        )
      ) {
        setEventUnavailable(true);
        setLoadingEvent(false);
        return;
      }
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const uuidPattern =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        let eventQuery = supabase
          .from("events")
          .select(
            "id,slug,title,description,category,venue,city,banner_url,starts_at,status,ticket_tiers(id,price,available_quantity)",
          );
        eventQuery = uuidPattern.test(id)
          ? eventQuery.eq("id", id)
          : eventQuery.eq("slug", id);
        const { data: eventRow } = await eventQuery.maybeSingle();
        if (!eventRow || eventRow.status !== "published") {
          setEventUnavailable(true);
          setLoadingEvent(false);
          return;
        }
        const tier = eventRow.ticket_tiers?.[0];
        setAvailableQuantity(tier?.available_quantity || 0);
        setDatabaseEvent({
          id: eventRow.id,
          title: eventRow.title,
          price: tier?.price || 0,
          image:
            eventRow.banner_url ||
            "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85",
        });
        if (tier?.id) setTierId(tier.id);
        setLoadingEvent(false);
        const { data } = await supabase
          .from("ticket_tiers")
          .select("id")
          .eq("event_id", eventRow.id)
          .eq("price", 0)
          .maybeSingle();
        if (data?.id) setTierId(data.id);
      } catch {
        setEventUnavailable(true);
        setLoadingEvent(false);
      }
    }
    loadTier();
  }, [id]);
  const event = databaseEvent || {
    id,
    title: "Loading event",
    price: 0,
    image: "",
  };
  const available = availableQuantity;
  const gross = event.price * quantity;
  const fee = 0;
  const total = event.price * quantity + fee;
  useEffect(() => {
    if (!holdExpiresAt) return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((holdExpiresAt - Date.now()) / 1000),
      );
      setSecondsLeft(remaining);
      if (remaining === 0) {
        releaseHold(holdId);
        setHoldId("");
        setHoldExpiresAt(0);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [holdExpiresAt, holdId]);
  useEffect(() => {
    if (holdId) return;
    const hold = createHold(event.id, quantity);
    if (hold) {
      setHoldId(hold.id);
      setHoldExpiresAt(hold.expiresAt);
    }
  }, [event.id, quantity]);
  function changeQuantity(nextQuantity) {
    if (holdId) {
      releaseHold(holdId);
      setHoldId("");
      setHoldExpiresAt(0);
    }
    setQuantity(Math.max(1, Math.min(availableQuantity, nextQuantity)));
  }
  async function completePayment() {
    if (
      !buyerName.trim() ||
      !buyerEmail.trim() ||
      !buyerPhone.trim() ||
      !buyerGender
    ) {
      setPaymentError("Enter your name, email, phone number and gender.");
      return;
    }
    if (quantity > available) return;

    setLoading(true);
    setPaymentError("");
    try {
      if (holdId && !consumeHold(holdId)) {
        setPaymentError(
          "Your 10-minute ticket hold has expired. Please select tickets again.",
        );
        return;
      }
      let token = `TIX-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
      if (tierId || process.env.NEXT_PUBLIC_SUPABASE_URL) {
        const issueResponse = await fetch("/api/tickets/issue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventId: id,
            quantity,
            buyerName,
            buyerEmail,
            buyerPhone,
            buyerGender,
          }),
        });
        const issued = await issueResponse.json().catch(() => ({}));
        if (!issueResponse.ok) {
          const issueClient = await import("@/lib/supabase/client");
          const supabase = issueClient.createClient();
          let eventRow = null;
          let eventError = null;
          if (
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
              id,
            )
          ) {
            const result = await supabase
              .from("events")
              .select("id,status")
              .eq("id", id)
              .eq("status", "published")
              .maybeSingle();
            eventRow = result.data;
            eventError = result.error;
          } else {
            const result = await supabase
              .from("events")
              .select("id,status")
              .eq("slug", id)
              .eq("status", "published")
              .maybeSingle();
            eventRow = result.data;
            eventError = result.error;
          }
          if (eventError || !eventRow)
            throw new Error(
              issued.error || issued.detail || "Could not issue ticket",
            );
          const { data: tier } = await supabase
            .from("ticket_tiers")
            .select("id,available_quantity")
            .eq("event_id", eventRow.id)
            .eq("price", 0)
            .maybeSingle();
          if (!tier) throw new Error("Free ticket tier not found");
          const { data, error } = await supabase.rpc("issue_free_tickets", {
            p_event_id: eventRow.id,
            p_tier_id: tier.id,
            p_quantity: quantity,
            p_buyer_name: buyerName,
            p_buyer_email: buyerEmail,
            p_buyer_phone: buyerPhone,
            p_buyer_gender: buyerGender,
          });
          if (error) throw new Error(error.message);
          issued.accessToken = data?.[0]?.access_token;
          issued.qrTokens = data?.[0]?.qr_tokens || [];
        }

        token = issued.qrTokens?.[0] || issued.accessToken || token;
        if (issued.accessToken) {
          localStorage.setItem(
            `tixora-ticket-${issued.accessToken}`,
            JSON.stringify({
              token: issued.accessToken,
              eventId: id,
              eventTitle: event.title,
              buyerName,
              buyerEmail,
              quantity,
              tier: "General Admission",
              total: 0,
              issuedAt: new Date().toISOString(),
            }),
          );
          issued.qrTokens?.forEach((rawToken, index) => {
            localStorage.setItem(
              `tixora-ticket-${rawToken.toUpperCase()}`,
              JSON.stringify({
                token: rawToken,
                eventId: id,
                eventTitle: event.title,
                buyerName,
                buyerEmail,
                quantity: 1,
                tier: "General Admission",
                ticketIndex: index + 1,
                total: 0,
                issuedAt: new Date().toISOString(),
              }),
            );
          });
        }
      }
      const order = {
        token,
        eventId: event.id,
        eventTitle: event.title,
        buyerName,
        buyerEmail,
        quantity,
        tier: "General Admission",
        subtotal: gross,
        serviceFee: fee,
        total,
        paidAt: new Date().toISOString(),
        demo: true,
      };
      localStorage.setItem(`tixora-ticket-${token}`, JSON.stringify(order));
      setPaidToken(token);
      setPaid(true);
    } catch (error) {
      setPaymentError(error.message);
    } finally {
      setLoading(false);
    }
  }
  if (eventUnavailable) {
    return (
      <>
        <Header />
        <main className="detail-page">
          <Link className="back-link" href="/events">
            <ArrowLeft size={17} /> Back to events
          </Link>
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h1>Checkout unavailable</h1>
                <p>
                  This event is cancelled or no longer available for ticket
                  booking.
                </p>
              </div>
            </div>
          </section>
        </main>
      </>
    );
  }
  if (loadingEvent) {
    return (
      <>
        <Header />
        <main className="detail-page">
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h1>Loading checkout...</h1>
              </div>
            </div>
          </section>
        </main>
      </>
    );
  }
  if (paid) {
    const token = paidToken || "demo";
    return (
      <>
        <Header />
        <main className="success-page">
          <div className="success-card">
            <div className="success-icon">
              <Check size={32} />
            </div>
            <span className="eyebrow">Demo ticket created</span>
            <h1>
              You’re going to
              <br />
              {event.title}!
            </h1>
            <p>No payment was required.</p>
            <Link className="pay-button" href={`/ticket/${token}`}>
              View my ticket <ArrowRight size={18} />
            </Link>
          </div>
        </main>
      </>
    );
  }
  return (
    <>
      <Header />
      <main className="checkout-page">
        <div className="checkout-main">
          <Link className="back-link" href={`/events/${event.id}`}>
            <ArrowLeft size={17} /> Back
          </Link>
          <h1>Checkout</h1>
          {secondsLeft > 0 && (
            <div className="hold-note">
              Ticket hold expires in {Math.floor(secondsLeft / 60)}:
              {String(secondsLeft % 60).padStart(2, "0")}
            </div>
          )}
          <div className="checkout-form">
            <h2>Your information</h2>
            <label>
              Full name
              <input
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Enter your full name"
              />
            </label>
            <label>
              Email address
              <input
                type="email"
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <label>
              Phone number
              <div className="phone-input">
                <span>+234</span>
                <input
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  placeholder="801 234 5678"
                />
              </div>
            </label>
            <label>
              Gender
              <select
                value={buyerGender}
                onChange={(e) => setBuyerGender(e.target.value)}
              >
                <option value="">Select gender</option>
                <option>Female</option>
                <option>Male</option>
                <option>Prefer not to say</option>
              </select>
            </label>
          </div>
        </div>
        <aside className="order-summary">
          <h3>Order summary</h3>
          <div className="summary-event">
            <img src={event.image} alt="" />
            <div>
              <strong>{event.title}</strong>
              <span>12 Dec · 6:00 PM</span>
            </div>
          </div>
          <div className="summary-line">
            <span>{quantity} × General Admission</span>
            <strong>₦{(event.price * quantity).toLocaleString()}</strong>
          </div>
          <div className="summary-line">
            <span>Service fee</span>
            <strong>₦{fee.toLocaleString()}</strong>
          </div>
          <div className="summary-total">
            <span>Total</span>
            <strong>₦{total.toLocaleString()}</strong>
          </div>
          <div className="quantity-row">
            <span>Quantity</span>
            <div>
              <button
                type="button"
                onClick={() => changeQuantity(quantity - 1)}
                aria-label="Decrease quantity"
              >
                <Minus size={15} />
              </button>
              <strong>{quantity}</strong>
              <button
                type="button"
                onClick={() => changeQuantity(quantity + 1)}
                aria-label="Increase quantity"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>
          {paymentError && <p className="payment-error">{paymentError}</p>}
          {available === 0 ? (
            <button className="pay-button" disabled>
              Sold out
            </button>
          ) : (
            <button
              className="pay-button"
              onClick={completePayment}
              disabled={loading}
            >
              {loading ? "Creating ticket..." : "Get free demo ticket"}{" "}
              <ArrowRight size={18} />
            </button>
          )}
          <p className="secure-lock">
            <ShieldCheck size={15} /> Demo ticket · No payment required
          </p>
        </aside>
      </main>
    </>
  );
}
