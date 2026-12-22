"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertTriangle, Banknote, BadgePercent, Check, ChevronLeft, Clock, Loader2, MapPin, ShieldCheck, ShoppingBag, Smartphone, Store, Users } from "lucide-react";
import { PICKUP_POINTS } from "@/data/catalog";
import { useDishMap, useStore } from "@/lib/store";
import type { PickupSlot } from "@/lib/types";
import { cn, computeBill, FEES, getSlots, inr } from "@/lib/utils";
import { partnerOf } from "@/components/dish";
import { useToast } from "@/components/providers";
import { Button, Card, DemoBadge, DietMark, EmptyState, Img, LinkButton, QtyStepper, Sheet } from "@/components/ui";

export default function CartPage() {
  const router = useRouter();
  const toast = useToast();
  const cart = useStore((s) => s.cart);
  const dishes = useStore((s) => s.dishes);
  const setQty = useStore((s) => s.setQty);
  const placeOrder = useStore((s) => s.placeOrder);
  const hostel = useStore((s) => s.session.hostel);
  const dishMap = useDishMap();

  const recommended = PICKUP_POINTS.find((p) => p.hostels.includes(hostel)) ?? PICKUP_POINTS[0];
  const slots = useMemo(() => getSlots(), []);
  const [pointId, setPointId] = useState(recommended.id);
  const [slot, setSlot] = useState<PickupSlot | undefined>(slots[0]);
  const [note, setNote] = useState("");
  const [pay, setPay] = useState<"upi" | "pickup">("upi");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [placing, setPlacing] = useState(false);

  const lines = cart.filter((l) => dishMap[l.dishId]);
  const unavailable = lines.filter((l) => !dishMap[l.dishId].available || dishMap[l.dishId].stock <= 0);
  const bill = computeBill(lines.filter((l) => !unavailable.includes(l)), dishMap);
  const partnerGroups = new Map<string, typeof lines>();
  for (const l of lines) {
    const pid = dishMap[l.dishId].partnerId;
    partnerGroups.set(pid, [...(partnerGroups.get(pid) ?? []), l]);
  }
  const byPartner = [...partnerGroups.entries()];
  const addOns = dishes.filter((d) => d.category === "sides" && d.available && d.stock > 0 && !cart.some((l) => l.dishId === d.id)).slice(0, 4);
  const offer = FEES.campusOffer;
  const toOffer = offer.minOrder - bill.itemTotal;
  const point = PICKUP_POINTS.find((p) => p.id === pointId)!;

  if (lines.length === 0) {
    return (
      <div className="px-4 pt-6">
        <EmptyState
          icon={<ShoppingBag className="size-7" />}
          title="Your cart is empty"
          text="Add a ₹35 dal or a protein bowl to complete tonight's mess meal."
          action={<LinkButton href="/meal">Browse Complete My Meal</LinkButton>}
        />
      </div>
    );
  }

  const confirm = () => {
    if (!slot) return;
    if (unavailable.length) {
      toast("Remove sold-out items to continue", "error");
      return;
    }
    setPlacing(true);
    setTimeout(() => {
      const order = placeOrder({ pickupPointId: pointId, slot, note: note.trim() || undefined });
      setPlacing(false);
      setConfirmOpen(false);
      if (!order) return toast("Could not place order — please try again", "error");
      router.push(`/orders/${order.id}?new=1`);
    }, 1100);
  };

  return (
    <div className="px-4 pb-40 pt-4 md:pb-10">
      <div className="flex items-center gap-2">
        <Link href="/meal" className="grid size-9 place-items-center rounded-full bg-white shadow-card ring-1 ring-line" aria-label="Back"><ChevronLeft className="size-5" /></Link>
        <h1 className="flex-1 text-xl font-extrabold tracking-tight md:text-2xl">Cart & pickup</h1>
        <DemoBadge text="Simulated checkout" />
      </div>

      <div className="mt-5 grid gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {/* Items grouped by partner */}
          <Card className="divide-y divide-line">
            {byPartner.map(([pid, ls]) => {
              const p = partnerOf(pid);
              return (
                <div key={pid} className="p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-ink-2"><Store className="size-4 text-brand-500" /> {p?.name} <ShieldCheck className="size-3.5 text-veg" /></p>
                  {ls.map((l) => {
                    const d = dishMap[l.dishId];
                    const out = !d.available || d.stock <= 0;
                    return (
                      <div key={l.dishId} className="flex items-center gap-3 py-2">
                        <Img src={d.image} alt={d.name} className="size-14 rounded-xl" />
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 text-[14.5px] font-bold"><DietMark diet={d.diet} /> <span className="truncate">{d.name}</span></p>
                          <p className="text-[12px] text-muted">{d.portion} · {inr(d.price)} each</p>
                          {out && <p className="mt-0.5 flex items-center gap-1 text-[12px] font-bold text-nonveg"><AlertTriangle className="size-3.5" /> Sold out — remove to continue</p>}
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <QtyStepper size="sm" qty={l.qty} onChange={(q) => setQty(l.dishId, q)} max={Math.min(d.stock, 10) || l.qty} />
                          <span className="text-[13px] font-bold tabular-nums">{inr(d.price * l.qty)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {byPartner.length > 1 && (
              <p className="flex items-center gap-2 bg-emerald-50/60 px-4 py-3 text-[12.5px] font-semibold text-emerald-800">
                <Users className="size-4" /> {byPartner.length} kitchens, one pickup — partners drop together in the same campus batch.
              </p>
            )}
          </Card>

          {addOns.length > 0 && (
            <div>
              <p className="mb-2 text-[13px] font-bold text-ink-2">Complete your meal</p>
              <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
                {addOns.map((d) => (
                  <div key={d.id} className="flex w-[220px] shrink-0 items-center gap-3 rounded-2xl bg-white p-2.5 ring-1 ring-line">
                    <Img src={d.image} alt={d.name} className="size-12 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold">{d.name}</p>
                      <p className="text-[12px] font-semibold text-muted">{inr(d.price)}</p>
                    </div>
                    <button onClick={() => { setQty(d.id, 1); toast(`${d.name} added`); }} className="rounded-lg bg-white px-2.5 py-1.5 text-[12px] font-extrabold text-veg ring-1 ring-line hover:bg-emerald-50">ADD</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pickup point */}
          <Card className="p-4">
            <h2 className="flex items-center gap-2 font-extrabold"><MapPin className="size-5 text-brand-500" /> Campus pickup point</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">Orders are grouped per point & time window, so there&apos;s no delivery fee.</p>
            <div className="mt-3 space-y-2" role="radiogroup" aria-label="Pickup point">
              {PICKUP_POINTS.map((p) => (
                <button key={p.id} role="radio" aria-checked={pointId === p.id} onClick={() => setPointId(p.id)} className={cn("flex w-full items-start gap-3 rounded-xl p-3 text-left ring-1 transition", pointId === p.id ? "bg-brand-50 ring-2 ring-brand-500" : "ring-line hover:ring-ink/25")}>
                  <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ring-2", pointId === p.id ? "bg-brand-500 ring-brand-500" : "ring-line")}>
                    {pointId === p.id && <Check className="size-3 text-white" strokeWidth={4} />}
                  </span>
                  <span className="flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-[14px] font-bold">
                      {p.name}
                      {p.id === recommended.id && <span className="rounded-md bg-veg px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Nearest to {hostel}</span>}
                    </span>
                    <span className="block text-[12.5px] text-muted">{p.landmark} · {p.walkMins} min walk · open {p.hours}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          {/* Slot */}
          <Card className="p-4">
            <h2 className="flex items-center gap-2 font-extrabold"><Clock className="size-5 text-brand-500" /> Pickup time</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">Kitchens need {30} min to batch-cook, so the earliest slots are greyed out.</p>
            {(["Today", "Tomorrow"] as const).map((day) => {
              const daySlots = slots.filter((s) => s.day === day);
              if (!daySlots.length) return null;
              return (
                <div key={day} className="mt-3">
                  <p className="mb-2 text-[12px] font-bold uppercase tracking-wide text-faint">{day}</p>
                  <div className="flex flex-wrap gap-2">
                    {daySlots.map((s) => (
                      <button key={s.id} onClick={() => setSlot(s)} aria-pressed={slot?.id === s.id} className={cn("rounded-xl px-3 py-2 text-left ring-1 transition", slot?.id === s.id ? "bg-ink text-white ring-ink" : "bg-white ring-line hover:ring-ink/25")}>
                        <span className="block text-[13px] font-bold">{s.label}</span>
                        <span className={cn("block text-[11px]", slot?.id === s.id ? "text-white/70" : "text-muted")}>{s.meal}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            <label htmlFor="note" className="mt-4 block text-[12px] font-bold uppercase tracking-wide text-faint">Note for the kitchen (optional)</label>
            <input id="note" value={note} onChange={(e) => setNote(e.target.value.slice(0, 80))} placeholder="e.g. less spicy, no onion" className="mt-1.5 h-11 w-full rounded-xl bg-cream px-3.5 text-sm outline-none ring-1 ring-line focus:ring-2 focus:ring-brand-400" />
          </Card>
        </div>

        {/* Bill */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          {toOffer > 0 ? (
            <div className="flex items-center gap-2 rounded-2xl bg-sky-50 p-3 text-[13px] font-semibold text-sky-800 ring-1 ring-sky-100">
              <BadgePercent className="size-4 shrink-0" /> Add {inr(toOffer)} more to unlock {offer.code}: {offer.pct}% off (up to {inr(offer.cap)})
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-3 text-[13px] font-semibold text-emerald-800 ring-1 ring-emerald-100">
              <BadgePercent className="size-4 shrink-0" /> {offer.code} applied — you save {inr(bill.discount)}
            </div>
          )}
          <Card className="p-4">
            <h2 className="font-extrabold">Bill details</h2>
            <dl className="mt-3 space-y-2 text-[14px]">
              <Row k={`Item total (${bill.itemCount} item${bill.itemCount > 1 ? "s" : ""})`} v={inr(bill.itemTotal)} />
              <Row k={`Packaging (₹${FEES.packagingPerItem}/item, max ₹${FEES.packagingCap})`} v={inr(bill.packaging)} />
              <Row k="Platform fee" v={inr(bill.platformFee)} />
              <Row k="Delivery fee" v={<span><s className="mr-1.5 text-faint">{inr(bill.deliverySaved)}</s><b className="text-veg">FREE</b></span>} />
              {bill.discount > 0 && <Row k={`Campus offer (${offer.code})`} v={<b className="text-veg">−{inr(bill.discount)}</b>} />}
            </dl>
            <div className="my-3 border-t border-dashed border-line" />
            <div className="flex items-center justify-between text-[16px] font-extrabold"><span>To pay</span><span className="tabular-nums">{inr(bill.total)}</span></div>
            <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[12px] font-semibold text-emerald-800">You save {inr(bill.deliverySaved + bill.discount)} with grouped campus pickup{bill.discount ? " + offer" : ""}</p>
          </Card>

          <Card className="p-4">
            <h2 className="font-extrabold">Payment</h2>
            <p className="text-[12px] text-muted">Simulated for the demo — no money is charged.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {([["upi", "UPI (demo)", Smartphone], ["pickup", "Pay at pickup", Banknote]] as const).map(([id, label, Icon]) => (
                <button key={id} onClick={() => setPay(id)} aria-pressed={pay === id} className={cn("flex items-center gap-2 rounded-xl p-3 text-[13px] font-bold ring-1", pay === id ? "bg-brand-50 ring-2 ring-brand-500" : "ring-line")}>
                  <Icon className="size-4 text-brand-600" /> {label}
                </button>
              ))}
            </div>
          </Card>

          <div className="fixed inset-x-0 bottom-16 z-40 border-t border-line bg-white p-3 md:static md:border-0 md:bg-transparent md:p-0">
            <div className="mx-auto max-w-lg">
              <Button size="lg" className="w-full" disabled={!slot || unavailable.length > 0} onClick={() => setConfirmOpen(true)}>
                {unavailable.length ? "Remove sold-out items" : `Place order · ${inr(bill.total)}`}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Sheet
        open={confirmOpen}
        onClose={() => !placing && setConfirmOpen(false)}
        title="Confirm your order"
        footer={
          <Button size="lg" className="w-full" onClick={confirm} disabled={placing}>
            {placing ? <><Loader2 className="size-5 animate-spin" /> Placing order…</> : `Confirm & pay ${inr(bill.total)}`}
          </Button>
        }
      >
        <div className="space-y-3 p-5 text-[14px]">
          <div className="rounded-2xl bg-cream p-3.5 ring-1 ring-line">
            {lines.map((l) => (
              <div key={l.dishId} className="flex justify-between py-0.5"><span>{l.qty} × {dishMap[l.dishId].name}</span><span className="font-semibold tabular-nums">{inr(dishMap[l.dishId].price * l.qty)}</span></div>
            ))}
          </div>
          <p className="flex items-center gap-2"><MapPin className="size-4 text-brand-500" /> <b>{point.name}</b> · {point.landmark}</p>
          <p className="flex items-center gap-2"><Clock className="size-4 text-brand-500" /> {slot?.day}, {slot?.label}</p>
          <p className="flex items-center gap-2">{pay === "upi" ? <Smartphone className="size-4 text-brand-500" /> : <Banknote className="size-4 text-brand-500" />} {pay === "upi" ? "UPI (simulated)" : "Pay at pickup"}</p>
          <p className="rounded-xl bg-amber-50 p-3 text-[12.5px] font-semibold text-amber-800 ring-1 ring-amber-200">
            Demonstration only: this creates a simulated order stored in your browser. It is not a real Swiggy order and no payment is made.
          </p>
        </div>
      </Sheet>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-ink-2">{k}</dt>
      <dd className="font-semibold tabular-nums">{v}</dd>
    </div>
  );
}
