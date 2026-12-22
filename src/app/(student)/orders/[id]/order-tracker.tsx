"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, ChefHat, ChevronLeft, CircleCheckBig, ClipboardCheck, Clock, FastForward, MapPin, PackageCheck, Receipt, SearchX, ShieldCheck, XCircle } from "lucide-react";
import { PICKUP_POINTS } from "@/data/catalog";
import { STATUS_FLOW, useStore } from "@/lib/store";
import type { OrderStatus } from "@/lib/types";
import { clockTime, cn, inr } from "@/lib/utils";
import { partnerOf, STATUS_LABEL } from "@/components/dish";
import { useToast } from "@/components/providers";
import { Button, Card, DemoBadge, DietMark, EmptyState, LinkButton, Toggle } from "@/components/ui";

const STEP_INFO: Record<Exclude<OrderStatus, "rejected">, { icon: React.ElementType; text: string }> = {
  placed: { icon: Receipt, text: "We've sent your order to the kitchen" },
  confirmed: { icon: ClipboardCheck, text: "The cook accepted and added it to the next batch" },
  preparing: { icon: ChefHat, text: "Being cooked fresh for your pickup window" },
  ready: { icon: PackageCheck, text: "Dropped at your pickup point — show your code" },
  collected: { icon: CircleCheckBig, text: "Enjoy your meal!" },
};

export function OrderTracker({ id }: { id: string }) {
  const sp = useSearchParams();
  const isNew = sp.get("new") === "1";
  const toast = useToast();
  const order = useStore((s) => s.orders.find((o) => o.id === id));
  const autoSimulate = useStore((s) => s.autoSimulate);
  const setAutoSimulate = useStore((s) => s.setAutoSimulate);
  const advance = useStore((s) => s.advance);
  const verifyPickup = useStore((s) => s.verifyPickup);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");

  if (!order) {
    return <EmptyState icon={<SearchX className="size-7" />} title="Order not found" text="This order isn't stored in this browser. Demo orders live in local storage." action={<LinkButton href="/orders">View my orders</LinkButton>} />;
  }

  const point = PICKUP_POINTS.find((p) => p.id === order.pickupPointId);
  const idx = STATUS_FLOW.indexOf(order.status);
  const rejected = order.status === "rejected";
  const done = order.status === "collected";
  const partners = [...new Set(order.items.map((i) => i.partnerId))].map(partnerOf).filter(Boolean);
  const at = (s: OrderStatus) => order.history.find((h) => h.status === s)?.at;

  const tryCollect = () => {
    if (verifyPickup(order.id, code)) {
      toast("Pickup verified — order collected");
      setCode("");
    } else setCodeError(order.status !== "ready" ? "Order isn't ready yet" : "Code doesn't match");
  };

  return (
    <div className="px-4 pb-10 pt-4">
      <div className="flex items-center gap-2">
        <Link href="/orders" className="grid size-9 place-items-center rounded-full bg-white shadow-card ring-1 ring-line" aria-label="Back to orders"><ChevronLeft className="size-5" /></Link>
        <div className="flex-1">
          <h1 className="text-xl font-extrabold tracking-tight">Order {order.id}</h1>
          <p className="text-[12.5px] text-muted">Placed at {clockTime(order.createdAt)}</p>
        </div>
        <DemoBadge text="Simulated order" />
      </div>

      {isNew && idx <= 1 && !rejected && (
        <div className="animate-pop mt-4 flex items-center gap-3 rounded-2xl bg-veg p-4 text-white shadow-lift">
          <CheckCircle2 className="size-9 shrink-0" />
          <div>
            <p className="text-lg font-extrabold">Order placed!</p>
            <p className="text-[13px] text-white/85">We&apos;ll notify you when it reaches {point?.name}.</p>
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {/* Pickup code */}
          {!rejected && (
            <Card className={cn("overflow-hidden", order.status === "ready" && "ring-2 ring-veg")}>
              <div className={cn("p-5 text-center", order.status === "ready" ? "bg-emerald-50" : "bg-brand-50")}>
                <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-muted">Pickup code</p>
                <div className="mt-2 flex justify-center gap-2">
                  {order.code.split("").map((c, i) => (
                    <span key={i} className={cn("grid h-16 w-13 place-items-center rounded-2xl bg-white text-4xl font-extrabold shadow-card", done && "text-faint line-through")}>{c}</span>
                  ))}
                </div>
                <p className="mt-3 text-[13px] font-semibold text-ink-2">{done ? "Code used — order collected" : order.status === "ready" ? "Your food is waiting! Show this code at the counter." : "Show this code when you collect your order"}</p>
              </div>
              <div className="grid grid-cols-2 divide-x divide-line border-t border-line text-[13px]">
                <div className="p-3.5">
                  <p className="flex items-center gap-1.5 font-bold"><MapPin className="size-4 text-brand-500" /> {point?.name}</p>
                  <p className="text-muted">{point?.landmark}</p>
                </div>
                <div className="p-3.5">
                  <p className="flex items-center gap-1.5 font-bold"><Clock className="size-4 text-brand-500" /> {order.slot.day}</p>
                  <p className="text-muted">{order.slot.label}</p>
                </div>
              </div>
            </Card>
          )}

          {/* Timeline */}
          <Card className="p-5">
            <h2 className="font-extrabold">{rejected ? "Order declined" : STATUS_LABEL[order.status]}</h2>
            {rejected ? (
              <div className="mt-3 flex items-start gap-3 rounded-xl bg-red-50 p-3.5 text-[13.5px] text-red-800">
                <XCircle className="mt-0.5 size-5 shrink-0" />
                <div>The kitchen couldn&apos;t take this order (they may have run out). In a live system you&apos;d be refunded automatically.
                  <div className="mt-3"><LinkButton href="/meal" size="sm">Order something else</LinkButton></div>
                </div>
              </div>
            ) : (
              <ol className="mt-4">
                {STATUS_FLOW.map((s, i) => {
                  const info = STEP_INFO[s as Exclude<OrderStatus, "rejected">];
                  const reached = i <= idx;
                  const current = i === idx && !done;
                  const Icon = info.icon;
                  return (
                    <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
                      {i < STATUS_FLOW.length - 1 && <span className={cn("absolute left-[17px] top-9 h-[calc(100%-28px)] w-0.5", i < idx ? "bg-veg" : "bg-line")} />}
                      <span className={cn("relative z-10 grid size-9 shrink-0 place-items-center rounded-full transition", reached ? (current ? "animate-pulse-ring bg-brand-500 text-white" : "bg-veg text-white") : "bg-sand text-faint")}>
                        <Icon className="size-[18px]" />
                      </span>
                      <div className="pt-1">
                        <p className={cn("text-[14.5px] font-bold", !reached && "text-faint")}>{STATUS_LABEL[s]}</p>
                        <p className={cn("text-[12.5px]", reached ? "text-muted" : "text-faint")}>
                          {reached && at(s) ? `${clockTime(at(s)!)} · ` : ""}{info.text}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="p-4">
            <h2 className="font-extrabold">Items</h2>
            {partners.map((p) => p && <p key={p.id} className="mt-1 flex items-center gap-1.5 text-[12.5px] font-semibold text-veg"><ShieldCheck className="size-3.5" /> {p.name}</p>)}
            <div className="mt-3 space-y-1.5 text-[14px]">
              {order.items.map((i) => (
                <div key={i.dishId} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5"><DietMark diet={i.diet} /> {i.qty} × {i.name}</span>
                  <span className="font-semibold tabular-nums">{inr(i.price * i.qty)}</span>
                </div>
              ))}
            </div>
            <div className="my-3 border-t border-dashed border-line" />
            <div className="space-y-1 text-[13px] text-ink-2">
              <div className="flex justify-between"><span>Packaging + platform fee</span><span>{inr(order.bill.packaging + order.bill.platformFee)}</span></div>
              <div className="flex justify-between"><span>Delivery (grouped pickup)</span><span className="font-bold text-veg">FREE</span></div>
              {order.bill.discount > 0 && <div className="flex justify-between"><span>Campus offer</span><span className="font-bold text-veg">−{inr(order.bill.discount)}</span></div>}
            </div>
            <div className="mt-2 flex justify-between text-[15px] font-extrabold"><span>Total</span><span>{inr(order.bill.total)}</span></div>
            {order.note && <p className="mt-3 rounded-lg bg-cream p-2.5 text-[12.5px] text-ink-2">Note: “{order.note}”</p>}
          </Card>

          {order.source === "student" && !rejected && !done && (
            <Card className="border-2 border-dashed border-amber-300 bg-amber-50/40 p-4 shadow-none">
              <p className="text-[12px] font-bold uppercase tracking-wider text-amber-700">Demo controls</p>
              <div className="mt-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-bold">Simulate kitchen automatically</p>
                  <p className="text-[12px] text-muted">Moves through statuses every few seconds. Turn off to drive it from the partner dashboard.</p>
                </div>
                <Toggle checked={autoSimulate} onChange={setAutoSimulate} label="Simulate kitchen automatically" />
              </div>
              {order.status !== "ready" && (
                <Button variant="secondary" size="sm" className="mt-3" onClick={() => advance(order.id)}><FastForward className="size-4" /> Advance to next status</Button>
              )}
              {order.status === "ready" && (
                <div className="mt-3">
                  <p className="text-[13px] font-semibold">Simulate collection — enter the pickup code as the counter staff would:</p>
                  <div className="mt-2 flex gap-2">
                    <input inputMode="numeric" aria-label="Pickup code" value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 4)); setCodeError(""); }} placeholder="Code" className="h-10 w-24 rounded-xl bg-white px-3 text-center font-extrabold tracking-[0.3em] outline-none ring-1 ring-line focus:ring-2 focus:ring-brand-400" />
                    <Button size="md" disabled={code.length !== 4} onClick={tryCollect}>Verify & collect</Button>
                  </div>
                  {codeError && <p className="mt-1.5 text-[12.5px] font-semibold text-nonveg">{codeError}</p>}
                  <Link href="/partner" className="mt-2 inline-block text-[12.5px] font-bold text-brand-600">Or verify from the partner dashboard →</Link>
                </div>
              )}
            </Card>
          )}

          {done && <LinkButton href="/meal" variant="secondary" className="w-full">Order again</LinkButton>}
        </div>
      </div>
    </div>
  );
}
