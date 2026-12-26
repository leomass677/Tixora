export const STOCK_KEY = "tixora-ticket-stock";
export const HOLD_KEY = "tixora-ticket-holds";

export function getStock(eventId, fallback = 2000) {
  if (typeof window === "undefined") return fallback;
  try {
    const stock = JSON.parse(localStorage.getItem(STOCK_KEY) || "{}");
    return Number.isInteger(stock[eventId]) ? stock[eventId] : fallback;
  } catch {
    return fallback;
  }
}

export function setStock(eventId, quantity) {
  if (typeof window === "undefined") return;
  const stock = JSON.parse(localStorage.getItem(STOCK_KEY) || "{}");
  localStorage.setItem(
    STOCK_KEY,
    JSON.stringify({ ...stock, [eventId]: Math.max(0, quantity) }),
  );
}

export function createHold(eventId, quantity, durationMinutes = 10) {
  if (typeof window === "undefined") return null;
  const available = getStock(eventId);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > available)
    return null;
  const holds = JSON.parse(localStorage.getItem(HOLD_KEY) || "{}");
  const now = Date.now();
  const holdId = `hold-${now}-${Math.random().toString(36).slice(2, 8)}`;
  const hold = {
    eventId,
    quantity,
    expiresAt: now + durationMinutes * 60 * 1000,
  };
  localStorage.setItem(HOLD_KEY, JSON.stringify({ ...holds, [holdId]: hold }));
  setStock(eventId, available - quantity);
  return { id: holdId, expiresAt: hold.expiresAt };
}

export function releaseHold(holdId) {
  if (typeof window === "undefined") return;
  const holds = JSON.parse(localStorage.getItem(HOLD_KEY) || "{}");
  const hold = holds[holdId];
  if (!hold) return;
  setStock(hold.eventId, getStock(hold.eventId) + hold.quantity);
  delete holds[holdId];
  localStorage.setItem(HOLD_KEY, JSON.stringify(holds));
}

export function consumeHold(holdId) {
  if (typeof window === "undefined") return false;
  const holds = JSON.parse(localStorage.getItem(HOLD_KEY) || "{}");
  const hold = holds[holdId];
  if (!hold || Date.now() >= hold.expiresAt) {
    if (hold) releaseHold(holdId);
    return false;
  }
  delete holds[holdId];
  localStorage.setItem(HOLD_KEY, JSON.stringify(holds));
  return true;
}
