export const events = [
  {
    id: "afro-nation-lagos",
    title: "Afro Nation Lagos",
    category: "Music",
    date: "SAT, 12 DEC",
    time: "6:00 PM",
    venue: "Eko Atlantic, Lagos",
    price: 18500,
    image:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=85",
    badge: true,
  },
  {
    id: "lagos-fashion-week",
    title: "The Lagos Fashion Week",
    category: "Fashion",
    date: "FRI, 18 DEC",
    time: "2:00 PM",
    venue: "Federal Palace, Lagos",
    price: 12000,
    image:
      "https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=900&q=85",
    badge: true,
  },
  {
    id: "tech-stars-conference",
    title: "Tech Stars Conference",
    category: "Tech",
    date: "SAT, 19 DEC",
    time: "9:00 AM",
    venue: "Landmark Centre, Lagos",
    price: 8000,
    image:
      "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=85",
    badge: true,
  },
  {
    id: "abuja-food-wine",
    title: "Abuja Food & Wine Fest",
    category: "Food",
    date: "SUN, 20 DEC",
    time: "12:00 PM",
    venue: "The Dome, Abuja",
    price: 6500,
    image:
      "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=85",
    badge: false,
  },
  {
    id: "designers-meet-lagos",
    title: "Designers Meet Lagos",
    category: "Business",
    date: "THU, 24 DEC",
    time: "10:00 AM",
    venue: "Lekki Coliseum, Lagos",
    price: 5000,
    image:
      "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=900&q=85",
    badge: true,
  },
  {
    id: "palm-wine-rhythm",
    title: "Palm Wine & Rhythm",
    category: "Music",
    date: "SAT, 26 DEC",
    time: "7:00 PM",
    venue: "Hard Rock Cafe, Lagos",
    price: 9500,
    image:
      "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=900&q=85",
    badge: false,
  },
];

export function getEvent(id) {
  return events.find((event) => event.id === id) || events[0];
}
