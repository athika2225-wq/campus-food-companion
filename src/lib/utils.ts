import clsx, { type ClassValue } from "clsx";
import type { Bill, CartLine, Dish, PickupSlot } from "./types";

export const cn = (...v: ClassValue[]) => clsx(v);

export const inr = (n: number, decimals = 0) =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------- Billing (Complete My Meal) ----------
export const FEES = {
  packagingPerItem: 2,
  packagingCap: 10,
  platformFee: 3,
  typicalDeliveryFee: 25,
  campusOffer: { code: "CAMPUS10", minOrder: 120, pct: 10, cap: 25 },
};

export function computeBill(lines: CartLine[], dishes: Record<string, Dish>): Bill {
  let itemTotal = 0;
  let itemCount = 0;
  for (const l of lines) {
    const dish = dishes[l.dishId];
    if (!dish) continue;
    itemTotal += dish.price * l.qty;
    itemCount += l.qty;
  }
  if (itemCount === 0) {
    return { itemTotal: 0, packaging: 0, platformFee: 0, deliveryFee: 0, deliverySaved: 0, discount: 0, total: 0, itemCount: 0 };
  }
  const packaging = Math.min(itemCount * FEES.packagingPerItem, FEES.packagingCap);
  const o = FEES.campusOffer;
  const discount = itemTotal >= o.minOrder ? Math.min(Math.round((itemTotal * o.pct) / 100), o.cap) : 0;
  const total = itemTotal + packaging + FEES.platformFee - discount;
  return {
    itemTotal, packaging, platformFee: FEES.platformFee, deliveryFee: 0,
    deliverySaved: FEES.typicalDeliveryFee, discount, total, itemCount,
  };
}

// ---------- Pickup slots ----------
const SLOT_DEFS: Omit<PickupSlot, "day" | "id">[] = [
  { label: "12:30 – 1:00 PM", meal: "Lunch", startMinutes: 12 * 60 + 30 },
  { label: "1:00 – 1:30 PM", meal: "Lunch", startMinutes: 13 * 60 },
  { label: "1:30 – 2:00 PM", meal: "Lunch", startMinutes: 13 * 60 + 30 },
  { label: "5:00 – 5:30 PM", meal: "Snacks", startMinutes: 17 * 60 },
  { label: "7:30 – 8:00 PM", meal: "Dinner", startMinutes: 19 * 60 + 30 },
  { label: "8:00 – 8:30 PM", meal: "Dinner", startMinutes: 20 * 60 },
  { label: "8:30 – 9:00 PM", meal: "Dinner", startMinutes: 20 * 60 + 30 },
  { label: "9:00 – 9:30 PM", meal: "Dinner", startMinutes: 21 * 60 },
];
export const SLOT_LEAD_MINUTES = 30; // kitchens need 30 min to batch-cook

export function getSlots(now = new Date()): PickupSlot[] {
  const mins = now.getHours() * 60 + now.getMinutes();
  const today = SLOT_DEFS.filter((s) => s.startMinutes - mins >= SLOT_LEAD_MINUTES).map((s) => ({
    ...s, day: "Today" as const, id: `today-${s.startMinutes}`,
  }));
  const tomorrow = SLOT_DEFS.map((s) => ({ ...s, day: "Tomorrow" as const, id: `tomorrow-${s.startMinutes}` }));
  return [...today, ...tomorrow].slice(0, 8);
}

// ---------- Ids ----------
export function makeOrderId() {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `CFC-${n}`;
}
export function makePickupCode() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function timeAgo(ts: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  return `${Math.round(h / 24)} d ago`;
}

export function clockTime(ts: number) {
  return new Date(ts).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}
