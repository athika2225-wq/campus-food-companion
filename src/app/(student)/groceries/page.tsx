"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, ChefHat, ChevronLeft, Clock, Info, Loader2, ShoppingBasket, Trash2 } from "lucide-react";
import { PRODUCT_MAP } from "@/data/grocery";
import { RECIPE_MAP } from "@/data/recipes";
import { useStore } from "@/lib/store";
import { inr } from "@/lib/utils";
import { Button, Card, DemoBadge, EmptyState, Img, LinkButton, QtyStepper, Sheet } from "@/components/ui";

const GROCERY_FEES = { handling: 4, deliveryFee: 30, freeDeliveryAbove: 199 };

export default function GroceriesPage() {
  const grocery = useStore((s) => s.grocery);
  const setQty = useStore((s) => s.setGroceryQty);
  const clear = useStore((s) => s.clearGrocery);
  const [placing, setPlacing] = useState(false);
  const [done, setDone] = useState<null | { id: string; total: number; packs: number }>(null);
  const [clearOpen, setClearOpen] = useState(false);

  const lines = grocery.filter((g) => PRODUCT_MAP[g.productId]);
  const itemTotal = lines.reduce((s, g) => s + PRODUCT_MAP[g.productId].price * g.qty, 0);
  const mrpTotal = lines.reduce((s, g) => s + PRODUCT_MAP[g.productId].mrp * g.qty, 0);
  const delivery = itemTotal >= GROCERY_FEES.freeDeliveryAbove ? 0 : GROCERY_FEES.deliveryFee;
  const total = itemTotal + delivery + GROCERY_FEES.handling;
  const packs = lines.reduce((s, g) => s + g.qty, 0);
  const recipes = [...new Set(lines.map((l) => l.recipeId).filter(Boolean))].map((id) => RECIPE_MAP[id!]).filter(Boolean);

  if (done) {
    return (
      <div className="mx-auto max-w-md px-4 pt-10 text-center">
        <CheckCircle2 className="mx-auto size-16 text-veg" />
        <h1 className="mt-4 text-2xl font-extrabold">Basket checkout simulated</h1>
        <p className="mt-2 text-[14px] text-ink-2">Simulated order <b>{done.id}</b> · {done.packs} packs · {inr(done.total)}</p>
        <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-[13px] font-semibold text-amber-800 ring-1 ring-amber-200">
          This is a demonstration. No Instamart order was placed and no payment was taken. In a live integration this basket would be handed to Instamart&apos;s cart.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <LinkButton href="/cooksmart" variant="secondary">Plan another meal</LinkButton>
          <LinkButton href="/home">Home</LinkButton>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="px-4 pt-6">
        <EmptyState icon={<ShoppingBasket className="size-7" />} title="Your grocery basket is empty" text="Open a CookSmart recipe and tap “Add all ingredients” to fill it in one go." action={<LinkButton href="/cooksmart">Open CookSmart</LinkButton>} />
      </div>
    );
  }

  const checkout = () => {
    setPlacing(true);
    setTimeout(() => {
      setDone({ id: `IM-DEMO-${Math.floor(10000 + Math.random() * 90000)}`, total, packs });
      clear();
      setPlacing(false);
    }, 1200);
  };

  return (
    <div className="px-4 pb-40 pt-4 md:pb-10">
      <div className="flex items-center gap-2">
        <Link href="/cooksmart/results" className="grid size-9 place-items-center rounded-full bg-white shadow-card ring-1 ring-line" aria-label="Back"><ChevronLeft className="size-5" /></Link>
        <div className="flex-1">
          <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">Grocery basket</h1>
          <p className="flex items-center gap-1 text-[12.5px] text-muted"><Clock className="size-3.5" /> Instamart-style delivery in ~12 min (simulated)</p>
        </div>
        <DemoBadge text="Simulated" />
      </div>

      {recipes.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px]">
          <ChefHat className="size-4 text-brand-500" /> For:
          {recipes.map((r) => <Link key={r.id} href={`/recipes/${r.id}`} className="rounded-full bg-white px-2.5 py-1 font-bold ring-1 ring-line hover:ring-brand-300">{r.name}</Link>)}
        </div>
      )}

      <div className="mt-4 grid gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_380px]">
        <Card className="divide-y divide-line">
          {lines.map((g) => {
            const p = PRODUCT_MAP[g.productId];
            return (
              <div key={g.productId} className="flex items-center gap-3 p-3.5">
                <Img src={p.image} alt={p.name} label={p.name.split(" ")[0]} className="size-16 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-faint">{p.brand}</p>
                  <p className="truncate text-[14px] font-bold">{p.name}</p>
                  <p className="text-[12px] text-muted">{p.packLabel} · {inr(p.price)} each</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <QtyStepper size="sm" qty={g.qty} onChange={(n) => setQty(g.productId, n)} max={20} />
                  <span className="text-[13px] font-bold tabular-nums">{inr(p.price * g.qty)}</span>
                </div>
              </div>
            );
          })}
          <div className="p-3.5">
            <button onClick={() => setClearOpen(true)} className="flex items-center gap-1.5 text-[13px] font-bold text-nonveg"><Trash2 className="size-4" /> Clear basket</button>
          </div>
        </Card>

        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-4">
            <h2 className="font-extrabold">Basket total</h2>
            <dl className="mt-3 space-y-2 text-[14px]">
              <div className="flex justify-between"><dt className="text-ink-2">Items ({packs} packs)</dt><dd className="font-semibold tabular-nums">{inr(itemTotal)}</dd></div>
              {mrpTotal > itemTotal && <div className="flex justify-between"><dt className="text-ink-2">You save vs MRP</dt><dd className="font-semibold text-veg">−{inr(mrpTotal - itemTotal)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-2">Delivery {delivery === 0 ? "" : `(free above ${inr(GROCERY_FEES.freeDeliveryAbove)})`}</dt><dd className="font-semibold">{delivery === 0 ? <b className="text-veg">FREE</b> : inr(delivery)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-2">Handling fee</dt><dd className="font-semibold">{inr(GROCERY_FEES.handling)}</dd></div>
            </dl>
            <div className="my-3 border-t border-dashed border-line" />
            <div className="flex justify-between text-[16px] font-extrabold"><span>Total</span><span className="tabular-nums">{inr(total)}</span></div>
            {delivery > 0 && <p className="mt-2 text-[12px] font-semibold text-sky-700">Add {inr(GROCERY_FEES.freeDeliveryAbove - itemTotal)} more for free delivery</p>}
            <p className="mt-3 flex items-start gap-1.5 text-[12px] text-muted"><Info className="mt-0.5 size-3.5 shrink-0" /> This is what you pay for full packs. Per-serving recipe cost is lower — see each recipe&apos;s cost breakdown.</p>
          </Card>
          <div className="fixed inset-x-0 bottom-16 z-40 border-t border-line bg-white p-3 md:static md:border-0 md:bg-transparent md:p-0">
            <div className="mx-auto max-w-lg">
              <Button size="lg" variant="dark" className="w-full" onClick={checkout} disabled={placing}>
                {placing ? <><Loader2 className="size-5 animate-spin" /> Simulating checkout…</> : `Simulate checkout · ${inr(total)}`}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Sheet open={clearOpen} onClose={() => setClearOpen(false)} title="Clear grocery basket?" footer={
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setClearOpen(false)}>Cancel</Button>
          <Button variant="danger" className="flex-1" onClick={() => { clear(); setClearOpen(false); }}>Clear</Button>
        </div>
      }>
        <p className="p-5 text-[14px] text-ink-2">All {packs} packs will be removed.</p>
      </Sheet>
    </div>
  );
}
