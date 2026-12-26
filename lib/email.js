export function isResendConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.startsWith("re_"));
}

export async function sendEmail({ to, subject, html }) {
  if (!isResendConfigured()) {
    return { mode: "demo", accepted: false };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || "Tixora <tickets@resend.dev>",
      to: [to],
      subject,
      html,
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || "Could not send email");
  }

  return { mode: "live", accepted: true, id: payload.id };
}
