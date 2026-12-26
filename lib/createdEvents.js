export function getCreatedEvents() {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("tixora-created-events") || "[]");
  } catch {
    return [];
  }
}

export function normalizeCreatedEvents(events) {
  return events.map((event) => ({
    id: event.id,
    title: event.title,
    category: event.category || "Other",
    date: "DRAFT",
    time: "TBD",
    venue:
      [event.venue, event.city].filter(Boolean).join(", ") ||
      "Venue to be confirmed",
    price: Math.max(0, Number(event.price || 0)),
    image:
      event.banner ||
      "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=85",
    badge: false,
    status: event.status || "draft",
    description: event.description || "",
    created: true,
  }));
}
