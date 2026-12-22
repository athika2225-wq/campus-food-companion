"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ChefHat, ChevronRight, MapPin, Search, Soup, Sparkles, UtensilsCrossed } from "lucide-react";
import { MESS_MENU, PARTNERS, PICKUP_POINTS } from "@/data/catalog";
import { useStore } from "@/lib/store";
import { cn, inr } from "@/lib/utils";
import { ActiveOrderBanner, DishTile, PartnerCard } from "@/components/dish";
import { DemoBadge, Img, SectionHeader } from "@/components/ui";

export default function HomePage() {
  const session = useStore((s) => s.session);
  const dishes = useStore((s) => s.dishes);
  const hour = new Date().getHours();
  const [messIdx, setMessIdx] = useState(hour < 15 ? 0 : 1);
  const mess = MESS_MENU[messIdx];
  const point = PICKUP_POINTS.find((p) => p.hostels.includes(session.hostel)) ?? PICKUP_POINTS[0];

  const { featured, popular, budget, messSuggest } = useMemo(() => {
    const live = dishes.filter((d) => d.available && d.stock > 0);
    return {
      featured: [...live].sort((a, b) => b.protein / b.price - a.protein / a.price).slice(0, 8),
      popular: [...live].sort((a, b) => b.ratingCount - a.ratingCount).slice(0, 8),
      budget: live.filter((d) => d.price <= 40).sort((a, b) => a.price - b.price),
      messSuggest: mess.suggest.map((id) => live.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => !!d),
    };
  }, [dishes, mess]);

  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-9 px-4 pb-6 pt-5">
      <div>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{greet}{session.name ? `, ${session.name.split(" ")[0]}` : ""}</h1>
          <DemoBadge />
        </div>
        <p className="mt-1 text-sm text-muted">What are we eating today? Your pickup point is <b className="text-ink-2">{point.name}</b> · {point.walkMins} min walk</p>
        <Link href="/explore" className="mt-4 flex h-12 items-center gap-3 rounded-2xl bg-white px-4 text-[14px] text-faint shadow-card ring-1 ring-line/70 transition hover:ring-brand-300">
          <Search className="size-5 text-brand-500" /> Search “paneer”, “dal”, “high protein”…
        </Link>
      </div>

      <ActiveOrderBanner />

      {/* Two pillars */}
      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/meal" className="group relative overflow-hidden rounded-[26px] bg-brand-500 p-5 text-white shadow-lift">
          <div className="relative z-10 max-w-[60%]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"><Soup className="size-3.5" /> Complete My Meal</span>
            <h2 className="mt-3 text-[22px] font-extrabold leading-tight">Single portions from verified home cooks</h2>
            <p className="mt-1.5 text-[13px] text-white/85">Dal ₹35 · Egg curry ₹45 · Paneer ₹65</p>
            <span className="mt-4 inline-flex items-center gap-1 rounded-xl bg-white px-3.5 py-2 text-sm font-bold text-brand-600 transition group-hover:gap-2">Order now <ArrowRight className="size-4" /></span>
          </div>
          <Img src="/images/food/dal.jpg" alt="" className="absolute -right-6 -bottom-6 size-52 rounded-full ring-8 ring-white/15 transition duration-500 group-hover:scale-105" />
        </Link>
        <Link href="/cooksmart" className="group relative overflow-hidden rounded-[26px] bg-ink p-5 text-white shadow-lift">
          <div className="relative z-10 max-w-[60%]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"><ChefHat className="size-3.5" /> CookSmart</span>
            <h2 className="mt-3 text-[22px] font-extrabold leading-tight">Meals that fit your budget & your stove</h2>
            <p className="mt-1.5 text-[13px] text-white/75">Recipes + an Instamart-style grocery basket</p>
            <span className="mt-4 inline-flex items-center gap-1 rounded-xl bg-brand-500 px-3.5 py-2 text-sm font-bold text-white transition group-hover:gap-2">Plan a meal <Sparkles className="size-4" /></span>
          </div>
          <Img src="/images/food/paneer-bowl.jpg" alt="" className="absolute -right-6 -bottom-6 size-52 rounded-full ring-8 ring-white/10 transition duration-500 group-hover:scale-105" />
        </Link>
      </div>

      {/* Complete your mess meal */}
      <section className="rounded-[26px] bg-white p-5 shadow-card ring-1 ring-line/70">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-600">Complete your mess meal</p>
            <h2 className="mt-1 text-lg font-extrabold">{session.hostel} mess · {mess.meal}</h2>
          </div>
          <div className="flex rounded-xl bg-sand p-1 text-xs font-bold">
            {MESS_MENU.map((m, i) => (
              <button key={m.meal} onClick={() => setMessIdx(i)} className={cn("rounded-lg px-3 py-1.5", i === messIdx ? "bg-white text-ink shadow-sm" : "text-muted")}>{m.meal}</button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <UtensilsCrossed className="mr-1 size-4 text-faint" />
          {mess.items.map((i) => <span key={i} className="rounded-full bg-cream px-2.5 py-1 text-[12px] font-semibold text-ink-2 ring-1 ring-line">{i}</span>)}
          <span className="rounded-full bg-red-50 px-2.5 py-1 text-[12px] font-bold text-red-700">{mess.missing}</span>
        </div>
        <p className="mt-4 text-[13px] font-semibold text-ink-2">Add one bowl to make it a complete meal:</p>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-4 overflow-x-auto px-5 pb-1">
          {messSuggest.map((d) => <DishTile key={d.id} dish={d} className="w-[170px]" />)}
        </div>
        <p className="mt-3 text-[11px] text-faint">Mess menu shown is illustrative demo data.</p>
      </section>

      <section>
        <SectionHeader title="Featured affordable food" subtitle="Most protein per rupee, from verified cooks" action={<SeeAll href="/meal" />} />
        <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
          {featured.map((d) => <DishTile key={d.id} dish={d} />)}
        </div>
      </section>

      <section>
        <SectionHeader title="Popular near campus" subtitle="Most ordered by IIT Kharagpur students" action={<SeeAll href="/meal?sort=popular" />} />
        <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
          {popular.map((d) => <DishTile key={d.id} dish={d} />)}
        </div>
      </section>

      <section>
        <SectionHeader title="Budget-friendly · under ₹40" subtitle="Month-end approved" action={<SeeAll href="/meal?price=40" />} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {budget.map((d) => (
            <Link key={d.id} href={`/meal/${d.id}`} className="group overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-line/70">
              <Img src={d.image} alt={d.name} label={d.name} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-105" />
              <div className="p-3">
                <p className="truncate text-sm font-bold">{d.name}</p>
                <p className="text-[13px] font-extrabold text-brand-600">{inr(d.price)} <span className="font-medium text-muted">· {d.portion}</span></p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader title="Verified food partners" subtitle="Hygiene-audited home kitchens & campus canteens" />
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
          {PARTNERS.map((p) => <PartnerCard key={p.id} id={p.id} />)}
        </div>
      </section>

      <Link href="/cooksmart" className="flex items-center gap-4 rounded-[26px] bg-emerald-50 p-5 ring-1 ring-emerald-100">
        <span className="grid size-12 place-items-center rounded-2xl bg-veg text-white"><ChefHat className="size-6" /></span>
        <div className="flex-1">
          <p className="font-extrabold text-ink">Cooking tonight instead?</p>
          <p className="text-[13px] text-ink-2">Tell CookSmart your budget and equipment — get recipes and a ready grocery basket.</p>
        </div>
        <ChevronRight className="size-5 text-veg" />
      </Link>

      <p className="flex items-center justify-center gap-1.5 pb-2 text-center text-[11px] text-faint">
        <MapPin className="size-3.5" /> Grouped hostel pickup means no delivery fee — kitchens batch-cook for each pickup window.
      </p>
    </div>
  );
}

function SeeAll({ href }: { href: string }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-0.5 text-sm font-bold text-brand-600 hover:text-brand-700">
      See all <ChevronRight className="size-4" />
    </Link>
  );
}
