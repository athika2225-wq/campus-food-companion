"use client";

import Link from "next/link";
import { ChevronRight, Clock, Dumbbell, ShieldCheck } from "lucide-react";
import { PARTNERS } from "@/data/catalog";
import { useStore } from "@/lib/store";
import type { Dish, Order } from "@/lib/types";
import { cn, inr } from "@/lib/utils";
import { useToast } from "./providers";
import { Badge, DietMark, Img, QtyStepper, Rating } from "./ui";

export const partnerOf = (id: string) => PARTNERS.find((p) => p.id === id);

function useDishQty(dish: Dish) {
  const qty = useStore((s) => s.cart.find((l) => l.dishId === dish.id)?.qty ?? 0);
  const setQty = useStore((s) => s.setQty);
  const toast = useToast();
  const change = (q: number) => {
    if (q > qty && qty === 0) toast(`${dish.name} added to cart`);
    setQty(dish.id, q);
  };
  return { qty, change };
}

/** Swiggy-style menu row: details left, photo + ADD right. */
export function DishRow({ dish }: { dish: Dish }) {
  const { qty, change } = useDishQty(dish);
  const partner = partnerOf(dish.partnerId);
  const soldOut = !dish.available || dish.stock <= 0;
  return (
    <div className={cn("flex gap-4 py-5", soldOut && "opacity-60")}>
      <Link href={`/meal/${dish.id}`} className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <DietMark diet={dish.diet} />
          {dish.tags[0] && <span className="text-[11px] font-bold uppercase tracking-wide text-brand-600">{dish.tags[0]}</span>}
        </div>
        <h3 className="mt-1 text-[16px] font-bold text-ink">{dish.name}</h3>
        <p className="mt-0.5 text-[15px] font-bold text-ink">{inr(dish.price)} <span className="text-xs font-semibold text-muted">· {dish.portion}</span></p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <Rating value={dish.rating} count={dish.ratingCount} />
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-ink-2"><Dumbbell className="size-3.5 text-brand-500" /> {dish.protein} g protein</span>
        </div>
        <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-muted">{dish.description}</p>
        {partner && <p className="mt-1.5 flex items-center gap-1 text-[12px] font-semibold text-ink-2"><ShieldCheck className="size-3.5 text-veg" /> {partner.name}</p>}
      </Link>
      <div className="relative w-[132px] shrink-0 sm:w-[150px]">
        <Link href={`/meal/${dish.id}`} aria-label={dish.name}>
          <Img src={dish.image} alt={dish.name} label={dish.name} className="aspect-[1/0.92] w-full rounded-2xl" />
        </Link>
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2">
          <QtyStepper qty={qty} onChange={change} max={Math.min(dish.stock, 10)} disabled={soldOut} />
        </div>
        {!soldOut && dish.stock <= 8 && <p className="mt-5 text-center text-[11px] font-semibold text-nonveg">Only {dish.stock} left</p>}
      </div>
    </div>
  );
}

/** Vertical card for carousels and grids. */
export function DishTile({ dish, className }: { dish: Dish; className?: string }) {
  const { qty, change } = useDishQty(dish);
  const soldOut = !dish.available || dish.stock <= 0;
  const partner = partnerOf(dish.partnerId);
  return (
    <div className={cn("group w-[200px] shrink-0", className)}>
      <Link href={`/meal/${dish.id}`} className="relative block overflow-hidden rounded-2xl">
        <Img src={dish.image} alt={dish.name} label={dish.name} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-2.5 pt-8">
          <p className="text-lg font-extrabold leading-none text-white">{inr(dish.price)}</p>
          <p className="text-[11px] font-semibold text-white/85">{dish.portion}</p>
        </div>
        {soldOut && <span className="absolute inset-0 grid place-items-center bg-white/60 text-sm font-extrabold text-ink">Sold out today</span>}
      </Link>
      <div className="mt-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 truncate text-[14.5px] font-bold text-ink"><DietMark diet={dish.diet} /> <span className="truncate">{dish.name}</span></p>
          <p className="mt-0.5 flex items-center gap-2 text-[12px] text-muted">
            <Rating value={dish.rating} className="text-[12px]" /> · {dish.protein} g protein
          </p>
          {partner && <p className="truncate text-[11.5px] text-faint">{partner.name}</p>}
        </div>
      </div>
      <div className="mt-2">
        <QtyStepper size="sm" qty={qty} onChange={change} max={Math.min(dish.stock, 10)} disabled={soldOut} />
      </div>
    </div>
  );
}

export function PartnerCard({ id }: { id: string }) {
  const p = partnerOf(id);
  const dishes = useStore((s) => s.dishes.filter((d) => d.partnerId === id && d.available).length);
  if (!p) return null;
  return (
    <Link href={`/meal?partner=${p.id}`} className="flex w-[270px] shrink-0 items-center gap-3 rounded-2xl bg-white p-3 shadow-card ring-1 ring-line/70 transition hover:shadow-lift">
      <Img src={p.image} alt={p.name} className="size-16 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-bold">{p.name}</p>
        <p className="truncate text-[12px] text-muted">{p.speciality}</p>
        <div className="mt-1 flex items-center gap-2">
          <Rating value={p.rating} className="text-[12px]" />
          <Badge tone="green"><ShieldCheck className="size-3" /> Hygiene {p.hygieneScore}</Badge>
        </div>
        <p className="mt-0.5 text-[11px] text-faint">{dishes} dishes today · {p.kitchenType}</p>
      </div>
    </Link>
  );
}

export const STATUS_LABEL: Record<Order["status"], string> = {
  placed: "Order placed",
  confirmed: "Confirmed by kitchen",
  preparing: "Being prepared",
  ready: "Ready for pickup",
  collected: "Collected",
  rejected: "Declined by kitchen",
};

export function ActiveOrderBanner() {
  const order = useStore((s) => s.orders.find((o) => o.source === "student" && !["collected", "rejected"].includes(o.status)));
  if (!order) return null;
  const ready = order.status === "ready";
  return (
    <Link href={`/orders/${order.id}`} className={cn("flex items-center gap-3 rounded-2xl p-3.5 text-white shadow-lift transition hover:brightness-105", ready ? "bg-veg" : "bg-ink")}>
      <span className={cn("grid size-10 place-items-center rounded-xl", ready ? "bg-white/20" : "animate-pulse-ring bg-brand-500")}>
        <Clock className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{STATUS_LABEL[order.status]} · {order.id}</p>
        <p className="truncate text-xs text-white/75">{ready ? `Show code ${order.code} at pickup` : `Pickup ${order.slot.day.toLowerCase()} ${order.slot.label}`}</p>
      </div>
      <ChevronRight className="size-5 opacity-80" />
    </Link>
  );
}
