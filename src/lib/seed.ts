// Deterministic demo orders so partner, pickup and admin screens have realistic volume.
import { DISHES, PICKUP_POINTS } from "@/data/catalog";
import type { Dish, Order, OrderItem, OrderStatus, PickupSlot } from "./types";
import { computeBill } from "./utils";

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const NAMES = [
  "Aarav S.", "Diya P.", "Rohan K.", "Ishita M.", "Kabir R.", "Ananya G.", "Vihaan T.", "Sneha B.",
  "Arjun N.", "Meera J.", "Aditya V.", "Tanvi D.", "Karthik L.", "Riya C.", "Siddharth A.", "Pooja H.",
  "Nikhil W.", "Sana Q.", "Yash O.", "Priya E.",
];

// Planned volume per pickup point (orders, items) — mirrors the "Hostel A: 12 orders, 18 items" brief.
const PLAN: { pointId: string; orders: number; items: number; slotLabel: string; meal: PickupSlot["meal"]; start: number }[] = [
  { pointId: "nehru-gate", orders: 12, items: 18, slotLabel: "8:00 – 8:30 PM", meal: "Dinner", start: 20 * 60 },
  { pointId: "tech-market", orders: 8, items: 11, slotLabel: "8:00 – 8:30 PM", meal: "Dinner", start: 20 * 60 },
  { pointId: "lbs-mmm", orders: 6, items: 9, slotLabel: "8:30 – 9:00 PM", meal: "Dinner", start: 20 * 60 + 30 },
  { pointId: "girls-zone", orders: 5, items: 7, slotLabel: "1:00 – 1:30 PM", meal: "Lunch", start: 13 * 60 },
];

const STATUS_MIX: OrderStatus[] = ["placed", "placed", "confirmed", "preparing", "preparing", "ready", "collected", "confirmed"];

export function seedOrders(now = Date.now()): Order[] {
  const r = rng(42);
  const dishes = DISHES.filter((d) => d.available);
  const dishMap: Record<string, Dish> = Object.fromEntries(DISHES.map((d) => [d.id, d]));
  const orders: Order[] = [];
  let n = 0;

  for (const plan of PLAN) {
    const point = PICKUP_POINTS.find((p) => p.id === plan.pointId)!;
    // distribute items: every order gets 1, extras spread
    const counts = Array(plan.orders).fill(1);
    for (let i = 0; i < plan.items - plan.orders; i++) counts[Math.floor(r() * plan.orders)]++;
    const slot: PickupSlot = { id: `seed-${plan.start}`, label: plan.slotLabel, meal: plan.meal, startMinutes: plan.start, day: "Today" };

    counts.forEach((itemCount, idx) => {
      const lines: Record<string, number> = {};
      for (let i = 0; i < itemCount; i++) {
        // weight toward paneer bhurji / dal / egg curry so "popular dishes" is meaningful
        const pick = r() < 0.45 ? ["paneer-bhurji", "home-dal", "egg-curry", "chicken-curry"][Math.floor(r() * 4)] : dishes[Math.floor(r() * dishes.length)].id;
        lines[pick] = (lines[pick] ?? 0) + 1;
      }
      const items: OrderItem[] = Object.entries(lines).map(([id, qty]) => {
        const d = dishMap[id];
        return { dishId: id, name: d.name, price: d.price, qty, partnerId: d.partnerId, image: d.image, diet: d.diet };
      });
      const status = STATUS_MIX[(idx + n) % STATUS_MIX.length];
      const createdAt = now - Math.floor(5 + r() * 70) * 60_000;
      const flow: OrderStatus[] = ["placed", "confirmed", "preparing", "ready", "collected"];
      const history = flow.slice(0, flow.indexOf(status) + 1).map((s, i) => ({ status: s, at: createdAt + i * 6 * 60_000 }));
      orders.push({
        id: `CFC-${(700100 + n * 37).toString()}`,
        code: String(1000 + Math.floor(r() * 9000)),
        items,
        bill: computeBill(items.map((i) => ({ dishId: i.dishId, qty: i.qty })), dishMap),
        pickupPointId: point.id,
        slot,
        status,
        history,
        createdAt,
        studentName: NAMES[n % NAMES.length],
        hostel: point.hostels[idx % Math.max(point.hostels.length, 1)] ?? "Nehru Hall",
        source: "seed",
      });
      n++;
    });
  }
  return orders.sort((a, b) => b.createdAt - a.createdAt);
}
