import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request) {
  return NextResponse.json({
    error: 'Payment initialization is disabled in the current free-ticket demo.',
    mode: 'disabled',
  }, { status: 410 })
  const body = await request.json().catch(() => null);
  const email = String(body?.email || "").trim();
  const amount = Number(body?.amount);
  const eventId = String(body?.eventId || "");
  const quantity = Number(body?.quantity || 1);
  const channel = String(body?.channel || "card");
  const tierId = String(body?.tierId || "");
  const name = String(body?.name || "").trim();
  const phone = String(body?.phone || "").trim();
  const gender = String(body?.gender || "").trim() || null;

  if (!email || !Number.isInteger(amount) || amount <= 0 || !eventId) {
    return NextResponse.json(
      { error: "Valid email, amount and event are required" },
      { status: 400 },
    );
  }

  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    return NextResponse.json({
      mode: "demo",
      reference: `TXR-${crypto.randomBytes(8).toString("hex")}`,
    });
  }

  const origin = new URL(request.url).origin;
  let payAmount = amount;
  let orderReference = null;
  const supabase = createAdminClient();

  if (supabase && tierId) {
    const { data: holdOrder, error: holdError } = await supabase.rpc(
      "create_checkout_order",
      {
        p_event_id: eventId,
        p_tier_id: tierId,
        p_quantity: quantity,
        p_buyer_name: name || "Guest",
        p_buyer_email: email,
        p_buyer_phone: phone || "",
        p_buyer_gender: gender,
      },
    );
    if (holdError || !holdOrder?.[0]) {
      return NextResponse.json(
        { error: holdError?.message || "Could not reserve tickets" },
        { status: 409 },
      );
    }
    payAmount = holdOrder[0].total;
    orderReference = holdOrder[0].order_id;
  }

  const response = await fetch(
    "https://api.paystack.co/transaction/initialize",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
          email,
        amount: payAmount * 100,
        currency: "NGN",
        callback_url: `${origin}/ticket/demo`,
        channels: [
          channel === "bank" ? "bank" : channel === "ussd" ? "ussd" : "card",
        ],
        metadata: {
          eventId,
          quantity,
          orderId: orderReference,
          orderReference,
          app: "Tixora",
        },
      }),
    },
  );

  const payload = await response.json();
  if (!response.ok || !payload.status) {
    return NextResponse.json(
      { error: payload.message || "Could not initialize payment" },
      { status: 502 },
    );
  }

  return NextResponse.json({
    mode: "live",
    authorizationUrl: payload.data.authorization_url,
    reference: payload.data.reference,
  });
}
