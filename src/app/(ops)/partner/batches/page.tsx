"use client";

import { useMemo, useState } from "react";
import { Boxes, ChefHat, ChevronDown, Clock, Home, MapPin, PackageCheck, Route, Truck, Users } from "lucide-react";
import { buildBatches, type Batch, type BatchStatus } from "@/lib/batches";
import { useStore } from "@/lib/store";
import { cn, inr } from "@/lib/utils";
import { useToast } from "@/components/providers";
import { Button, Card, Chip, DemoBadge, EmptyState, Stat } from "@/components/ui";

const PIPELINE: BatchStatus[] = ["Collecting orders", "Cooking", "At pickup point", "Completed"];
const TONE: Record<BatchStatus, string> = {
  "Collecting orders": "bg-sky-50 text-sky-700",
  Cooking: "bg-brand-50 text-brand-700",
  "At pickup point": "bg-emerald-50 text-emerald-700",
  Completed: "bg-sand text-ink-2",
};

export default function BatchesPage() {
  const toast = useToast();
  const orders = useStore((s) => s.orders);
  const setStatus = useStore((s) => s.setStatus);
  const batches = useMemo(() => buildBatches(orders), [orders]);
  const windows = [...new Set(batches.map((b) => `${b.day} · ${b.slotLabel}`))];
  const [win, setWin] = useState<string>("all");
  const [open, setOpen] = useState<string | null>(null);
  const shown = batches.filter((b) => win === "all" || `${b.day} · ${b.slotLabel}` === win);

  const totals = {
    batches: shown.length,
    orders: shown.reduce((s, b) => s + b.orders.length, 0),
    items: shown.reduce((s, b) => s + b.itemCount, 0),
  };
  const tripsSaved = totals.orders - totals.batches;
  const collectedPct = Math.round((shown.reduce((s, b) => s + b.collected, 0) / Math.max(totals.orders, 1)) * 100);

  const startCooking = (b: Batch) => {
    b.orders.forEach((o) => { if (o.status === "placed" || o.status === "confirmed") setStatus(o.id, "preparing"); });
    toast(`Batch for ${b.point.name} is cooking`);
  };
  const dropAtPoint = (b: Batch) => {
    b.orders.forEach((o) => { if (o.status !== "collected" && o.status !== "ready") setStatus(o.id, "ready"); });
    toast(`${b.orders.length} orders dropped at ${b.point.name}`);
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-brand-600"><Boxes className="size-4" /> Grouped campus pickup</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">Pickup batches</h1>
          <p className="text-[13.5px] text-muted">Orders are consolidated per pickup point and time window — one drop per batch instead of one delivery per order.</p>
        </div>
        <DemoBadge text="Simulated orders" />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Active batches" value={totals.batches} icon={<Boxes className="size-4" />} />
        <Stat label="Orders · items" value={`${totals.orders} · ${totals.items}`} icon={<PackageCheck className="size-4" />} tone="blue" />
        <Stat label="Delivery trips saved" value={tripsSaved} icon={<Route className="size-4" />} tone="green" sub={`${totals.orders} orders → ${totals.batches} drops`} />
        <Stat label="Collected so far" value={`${collectedPct}%`} icon={<Users className="size-4" />} tone="ink" sub="Pickup code verified" />
      </div>

      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
        <Chip active={win === "all"} onClick={() => setWin("all")}><Clock className="size-3.5" /> All windows</Chip>
        {windows.map((w) => <Chip key={w} active={win === w} onClick={() => setWin(w)}>{w}</Chip>)}
      </div>

      {shown.length === 0 ? (
        <Card className="mt-4"><EmptyState icon={<Truck className="size-7" />} title="No batches yet" text="Batches form automatically as students place orders for a pickup window." /></Card>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {shown.map((b) => {
            const stage = PIPELINE.indexOf(b.status);
            const expanded = open === b.id;
            return (
              <Card key={b.id} className="flex flex-col overflow-hidden">
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="flex items-center gap-1.5 text-[16px] font-extrabold"><MapPin className="size-4 text-brand-500" /> {b.point.name}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted">
                        <Home className="size-3.5" /> {b.point.hostels.length ? b.point.hostels.join(", ") : "Academic area"}
                      </p>
                    </div>
                    <span className={cn("shrink-0 rounded-lg px-2 py-1 text-[11.5px] font-bold", TONE[b.status])}>{b.status}</span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-cream p-2.5"><p className="text-2xl font-extrabold">{b.orders.length}</p><p className="text-[11px] font-semibold text-muted">orders</p></div>
                    <div className="rounded-xl bg-cream p-2.5"><p className="text-2xl font-extrabold">{b.itemCount}</p><p className="text-[11px] font-semibold text-muted">food items</p></div>
                    <div className="rounded-xl bg-cream p-2.5"><p className="text-[15px] font-extrabold leading-8">{b.slotLabel.replace(" PM", "")}</p><p className="text-[11px] font-semibold text-muted">{b.day} · {b.meal}</p></div>
                  </div>

                  {/* pipeline */}
                  <div className="mt-4 flex items-center gap-1" aria-label={`Batch stage: ${b.status}`}>
                    {PIPELINE.map((p, i) => (
                      <div key={p} className="flex-1">
                        <div className={cn("h-1.5 rounded-full", i <= stage ? "bg-veg" : "bg-sand")} />
                        <p className={cn("mt-1 text-[10px] font-bold", i <= stage ? "text-ink-2" : "text-faint")}>{p}</p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[12px] text-muted">{b.collected}/{b.orders.length} collected · {b.ready} waiting at counter · {b.partners.length} kitchen{b.partners.length > 1 ? "s" : ""} · {inr(b.value)} food value</p>

                  <button onClick={() => setOpen(expanded ? null : b.id)} aria-expanded={expanded} className="mt-3 flex items-center gap-1 text-[13px] font-bold text-brand-600">
                    Item quantities <ChevronDown className={cn("size-4 transition", expanded && "rotate-180")} />
                  </button>
                  {expanded && (
                    <table className="animate-pop mt-2 w-full text-[13px]">
                      <thead><tr className="text-left text-[11px] uppercase tracking-wide text-faint"><th className="py-1 font-bold">Dish</th><th className="py-1 font-bold">Kitchen</th><th className="py-1 text-right font-bold">Qty</th></tr></thead>
                      <tbody className="divide-y divide-line">
                        {b.items.map((i) => (
                          <tr key={i.name}><td className="py-1.5 font-semibold">{i.name}</td><td className="py-1.5 text-muted">{i.partner}</td><td className="py-1.5 text-right font-extrabold tabular-nums">{i.qty}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <div className="mt-auto flex gap-2 border-t border-line bg-cream/60 p-3">
                  <Button size="sm" variant="secondary" className="flex-1" disabled={!b.orders.some((o) => o.status === "placed" || o.status === "confirmed")} onClick={() => startCooking(b)}><ChefHat className="size-4" /> Start cooking</Button>
                  <Button size="sm" className="flex-1" disabled={!b.orders.some((o) => ["placed", "confirmed", "preparing"].includes(o.status))} onClick={() => dropAtPoint(b)}><Truck className="size-4" /> Drop at point</Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
