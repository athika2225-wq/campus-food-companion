import { PARTNERS, PICKUP_POINTS } from "@/data/catalog";
import type { Order, PickupPoint } from "./types";

export type BatchStatus = "Collecting orders" | "Cooking" | "At pickup point" | "Completed";

export interface Batch {
  id: string;
  point: PickupPoint;
  slotLabel: string;
  day: string;
  meal: string;
  startMinutes: number;
  orders: Order[];
  itemCount: number;
  items: { name: string; qty: number; partner: string }[];
  partners: string[];
  hostels: string[];
  collected: number;
  ready: number;
  status: BatchStatus;
  value: number;
}

export function buildBatches(orders: Order[]): Batch[] {
  const groups = new Map<string, Order[]>();
  for (const o of orders) {
    if (o.status === "rejected") continue;
    const key = `${o.pickupPointId}|${o.slot.day}|${o.slot.label}`;
    groups.set(key, [...(groups.get(key) ?? []), o]);
  }
  const batches: Batch[] = [];
  for (const [key, os] of groups) {
    const [pointId, day, slotLabel] = key.split("|");
    const point = PICKUP_POINTS.find((p) => p.id === pointId)!;
    const itemMap = new Map<string, { name: string; qty: number; partner: string }>();
    for (const o of os)
      for (const i of o.items) {
        const k = i.dishId;
        const cur = itemMap.get(k) ?? { name: i.name, qty: 0, partner: PARTNERS.find((p) => p.id === i.partnerId)?.name ?? i.partnerId };
        cur.qty += i.qty;
        itemMap.set(k, cur);
      }
    const collected = os.filter((o) => o.status === "collected").length;
    const ready = os.filter((o) => o.status === "ready").length;
    const cooking = os.filter((o) => o.status === "preparing").length;
    const status: BatchStatus =
      collected === os.length ? "Completed" : ready + collected === os.length ? "At pickup point" : cooking + ready + collected > 0 ? "Cooking" : "Collecting orders";
    batches.push({
      id: key,
      point,
      slotLabel,
      day,
      meal: os[0].slot.meal,
      startMinutes: os[0].slot.startMinutes,
      orders: os,
      itemCount: os.reduce((s, o) => s + o.items.reduce((n, i) => n + i.qty, 0), 0),
      items: [...itemMap.values()].sort((a, b) => b.qty - a.qty),
      partners: [...new Set(os.flatMap((o) => o.items.map((i) => i.partnerId)))],
      hostels: [...new Set(os.map((o) => o.hostel))],
      collected,
      ready,
      status,
      value: os.reduce((s, o) => s + o.bill.itemTotal, 0),
    });
  }
  const dayRank = (d: string) => (d === "Today" ? 0 : 1);
  return batches.sort((a, b) => dayRank(a.day) - dayRank(b.day) || a.startMinutes - b.startMinutes || b.orders.length - a.orders.length);
}
