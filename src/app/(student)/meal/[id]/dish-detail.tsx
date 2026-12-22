"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronLeft, Clock, Dumbbell, Flame, MapPin, ShieldCheck, ShoppingBag, SearchX, Soup, Timer, UtensilsCrossed } from "lucide-react";
import { PICKUP_POINTS } from "@/data/catalog";
import { useStore } from "@/lib/store";
import { cn, getSlots, inr } from "@/lib/utils";
import { DishTile, partnerOf } from "@/components/dish";
import { useToast } from "@/components/providers";
import { Badge, Button, DemoBadge, DietMark, EmptyState, Img, LinkButton, QtyStepper, Rating, SectionHeader } from "@/components/ui";

export function DishDetail({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const dish = useStore((s) => s.dishes.find((d) => d.id === id));
  const dishes = useStore((s) => s.dishes);
  const inCart = useStore((s) => s.cart.find((l) => l.dishId === id)?.qty ?? 0);
  const setQty = useStore((s) => s.setQty);
  const hostel = useStore((s) => s.session.hostel);
  const [qty, setLocalQty] = useState(Math.max(1, inCart));

  if (!dish) {
    return (
      <EmptyState icon={<SearchX className="size-7" />} title="Dish not found" text="It may have been removed from the menu by the kitchen." action={<LinkButton href="/meal">Browse dishes</LinkButton>} />
    );
  }

  const partner = partnerOf(dish.partnerId);
  const soldOut = !dish.available || dish.stock <= 0;
  const max = Math.min(dish.stock, 10);
  const point = PICKUP_POINTS.find((p) => p.hostels.includes(hostel)) ?? PICKUP_POINTS[0];
  const nextSlot = getSlots()[0];
  const pairs = dishes.filter((d) => d.id !== dish.id && d.available && d.stock > 0 && (d.category === "sides" || d.category === "dal" || d.diet === dish.diet)).slice(0, 6);

  const addToCart = () => {
    setQty(dish.id, qty);
    toast(inCart ? `Cart updated · ${qty} × ${dish.name}` : `${qty} × ${dish.name} added to cart`);
  };

  return (
    <div className="pb-32 md:pb-10">
      <div className="md:grid md:grid-cols-2 md:gap-8 md:px-4 md:pt-6">
        <div className="relative">
          <Img src={dish.image} alt={dish.name} label={dish.name} className="aspect-[4/3] w-full md:rounded-[28px]" />
          <button onClick={() => router.back()} aria-label="Back" className="absolute left-4 top-4 grid size-10 place-items-center rounded-full bg-white/95 shadow-card">
            <ChevronLeft className="size-5" />
          </button>
          <DemoBadge className="absolute right-4 top-4 bg-white/95" text="Demo price" />
        </div>

        <div className="px-4 pt-5 md:px-0 md:pt-0">
          <div className="flex items-center gap-2">
            <DietMark diet={dish.diet} />
            {dish.tags.map((t) => <Badge key={t} tone="brand">{t}</Badge>)}
          </div>
          <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-tight">{dish.name}</h1>
          <div className="mt-1.5 flex items-center gap-3">
            <Rating value={dish.rating} count={dish.ratingCount} />
            <span className="text-faint">·</span>
            <span className="text-[13px] font-semibold text-muted">{dish.portion}</span>
          </div>
          <p className="mt-3 text-3xl font-extrabold tracking-tight">{inr(dish.price)}</p>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{dish.description}</p>

          <div className="mt-5 grid grid-cols-4 gap-2">
            <Fact icon={<Dumbbell className="size-4" />} label="Protein" value={`${dish.protein} g`} />
            <Fact icon={<Flame className="size-4" />} label="Energy" value={`${dish.calories} kcal`} />
            <Fact icon={<Timer className="size-4" />} label="Prep" value={`${dish.prepMins} min`} />
            <Fact icon={<Soup className="size-4" />} label="₹ / 10 g prot." value={inr(Math.round((dish.price / dish.protein) * 10))} />
          </div>

          <div className="mt-5 flex items-start gap-3 rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
            <UtensilsCrossed className="mt-0.5 size-5 shrink-0 text-brand-600" />
            <div>
              <p className="text-[13px] font-extrabold text-brand-700">Complete your mess meal</p>
              <p className="text-[14px] text-ink-2">{dish.pairsWith}</p>
            </div>
          </div>

          {partner && (
            <Link href={`/meal?partner=${partner.id}`} className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-line/70">
              <Img src={partner.image} alt={partner.name} className="size-14 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold">{partner.name}</p>
                <p className="text-[12.5px] text-muted">by {partner.cook} · {partner.area}</p>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[12px] font-semibold text-veg">
                  <ShieldCheck className="size-3.5" /> Verified · Hygiene audit {partner.hygieneScore}/5 · {partner.kitchenType}
                </p>
              </div>
            </Link>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2 text-[13px]">
            <div className="rounded-2xl bg-white p-3.5 ring-1 ring-line">
              <p className="flex items-center gap-1.5 font-bold"><MapPin className="size-4 text-brand-500" /> Pickup</p>
              <p className="mt-0.5 text-muted">{point.name} · {point.walkMins} min walk</p>
            </div>
            <div className="rounded-2xl bg-white p-3.5 ring-1 ring-line">
              <p className="flex items-center gap-1.5 font-bold"><Clock className="size-4 text-brand-500" /> Next slot</p>
              <p className="mt-0.5 text-muted">{nextSlot ? `${nextSlot.day}, ${nextSlot.label}` : "Tomorrow"}</p>
            </div>
          </div>

          {/* Desktop add-to-cart */}
          <div className="mt-6 hidden items-center gap-3 md:flex">
            <QtyStepper qty={soldOut ? 0 : qty} onChange={(q) => setLocalQty(Math.max(1, q))} max={max} disabled={soldOut} />
            <Button size="lg" className="flex-1" disabled={soldOut} onClick={addToCart}>
              <ShoppingBag className="size-5" /> {soldOut ? "Sold out for today" : `${inCart ? "Update cart" : "Add to cart"} · ${inr(dish.price * qty)}`}
            </Button>
          </div>
          {inCart > 0 && <Link href="/cart" className="mt-3 hidden text-sm font-bold text-brand-600 md:inline-block">{inCart} in cart · Go to cart →</Link>}
          {!soldOut && dish.stock <= 8 && <p className="mt-3 text-[13px] font-semibold text-nonveg">Only {dish.stock} portions left today</p>}
        </div>
      </div>

      {pairs.length > 0 && (
        <section className="mt-10 px-4">
          <SectionHeader title="Goes well with" subtitle="Round off your meal" />
          <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
            {pairs.map((d) => <DishTile key={d.id} dish={d} className="w-[170px]" />)}
          </div>
        </section>
      )}

      {/* Mobile sticky bar */}
      <div className="fixed inset-x-0 bottom-16 z-40 border-t border-line bg-white p-3 md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <QtyStepper qty={soldOut ? 0 : qty} onChange={(q) => setLocalQty(Math.max(1, q))} max={max} disabled={soldOut} />
          <Button size="lg" className={cn("flex-1")} disabled={soldOut} onClick={addToCart}>
            {soldOut ? "Sold out" : `${inCart ? "Update" : "Add"} · ${inr(dish.price * qty)}`}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-2.5 text-center ring-1 ring-line">
      <span className="mx-auto grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-600">{icon}</span>
      <p className="mt-1 text-[14px] font-extrabold">{value}</p>
      <p className="text-[10.5px] font-semibold text-muted">{label}</p>
    </div>
  );
}
