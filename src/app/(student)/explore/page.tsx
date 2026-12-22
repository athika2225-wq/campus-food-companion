"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChefHat, Clock, Dumbbell, Search, SearchX, X } from "lucide-react";
import { CATEGORIES, PARTNERS } from "@/data/catalog";
import { RECIPES } from "@/data/recipes";
import { recipeCost } from "@/lib/cooksmart";
import { useStore } from "@/lib/store";
import { inr } from "@/lib/utils";
import { DishRow, PartnerCard } from "@/components/dish";
import { Badge, DietMark, EmptyState, Img, SectionHeader } from "@/components/ui";

const QUICK = ["paneer", "dal", "egg", "high protein", "under 40", "no cooking", "chicken"];

export default function ExplorePage() {
  const dishes = useStore((s) => s.dishes);
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();

  const { dishHits, recipeHits } = useMemo(() => {
    if (!query) return { dishHits: [], recipeHits: [] };
    const matchDish = (d: (typeof dishes)[number]) => {
      if (query === "high protein") return d.protein >= 15;
      if (query === "under 40") return d.price <= 40;
      const partner = PARTNERS.find((p) => p.id === d.partnerId);
      return [d.name, d.category, d.description, ...d.tags, partner?.name ?? ""].join(" ").toLowerCase().includes(query);
    };
    const matchRecipe = (r: (typeof RECIPES)[number]) => {
      if (query === "high protein") return r.nutrition.protein >= 18;
      if (query === "under 40") return recipeCost(r) <= 40;
      if (query === "no cooking") return r.equipment.length === 0;
      return [r.name, r.description, ...r.tags, ...r.goals].join(" ").toLowerCase().includes(query);
    };
    return { dishHits: dishes.filter(matchDish), recipeHits: RECIPES.filter(matchRecipe) };
  }, [query, dishes]);

  return (
    <div className="px-4 pb-10 pt-5">
      <h1 className="text-2xl font-extrabold tracking-tight">Explore</h1>
      <div className="sticky top-16 z-30 -mx-4 bg-cream/95 px-4 py-3 backdrop-blur">
        <div className="flex h-12 items-center gap-3 rounded-2xl bg-white px-4 shadow-card ring-1 ring-line focus-within:ring-2 focus-within:ring-brand-400">
          <Search className="size-5 text-brand-500" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes, recipes, kitchens…" aria-label="Search" className="h-full flex-1 bg-transparent text-[15px] outline-none" />
          {q && <button onClick={() => setQ("")} aria-label="Clear search" className="grid size-7 place-items-center rounded-full bg-sand"><X className="size-4" /></button>}
        </div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {QUICK.map((t) => (
            <button key={t} onClick={() => setQ(t)} className="h-8 shrink-0 rounded-full bg-white px-3 text-[12.5px] font-semibold text-ink-2 ring-1 ring-line hover:ring-ink/30">{t}</button>
          ))}
        </div>
      </div>

      {!query ? (
        <div className="space-y-9 pt-3">
          <section>
            <SectionHeader title="What's on your mind?" />
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
              {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                <Link key={c.id} href={`/meal?category=${c.id}`} className="flex flex-col items-center gap-1.5">
                  <Img src={c.image} alt="" className="aspect-square w-full max-w-20 rounded-full" />
                  <span className="text-[12.5px] font-semibold text-ink-2">{c.label}</span>
                </Link>
              ))}
            </div>
          </section>
          <section>
            <SectionHeader title="CookSmart picks" subtitle="Cheap, quick recipes students love" action={<Link href="/cooksmart" className="text-sm font-bold text-brand-600">Personalise →</Link>} />
            <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
              {RECIPES.filter((r) => r.time <= 10).slice(0, 8).map((r) => <RecipeMini key={r.id} r={r} />)}
            </div>
          </section>
          <section>
            <SectionHeader title="All verified kitchens" />
            <div className="grid gap-3 md:grid-cols-2">
              {PARTNERS.map((p) => <PartnerCard key={p.id} id={p.id} />)}
            </div>
          </section>
        </div>
      ) : dishHits.length + recipeHits.length === 0 ? (
        <EmptyState icon={<SearchX className="size-7" />} title={`No results for “${q}”`} text="Try “dal”, “egg” or “high protein”." />
      ) : (
        <div className="space-y-8 pt-2">
          {dishHits.length > 0 && (
            <section>
              <SectionHeader title={`Order a portion (${dishHits.length})`} subtitle="Complete My Meal" />
              <div className="grid gap-x-10 md:grid-cols-2">
                {dishHits.map((d) => <div key={d.id} className="border-b border-dashed border-line"><DishRow dish={d} /></div>)}
              </div>
            </section>
          )}
          {recipeHits.length > 0 && (
            <section>
              <SectionHeader title={`Cook it yourself (${recipeHits.length})`} subtitle="CookSmart recipes" />
              <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2">
                {recipeHits.map((r) => <RecipeMini key={r.id} r={r} />)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function RecipeMini({ r }: { r: (typeof RECIPES)[number] }) {
  return (
    <Link href={`/recipes/${r.id}`} className="group w-[210px] shrink-0">
      <div className="relative overflow-hidden rounded-2xl">
        <Img src={r.image} alt={r.name} label={r.name} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-105" />
        <Badge tone="dark" className="absolute left-2 top-2"><ChefHat className="size-3" /> Recipe</Badge>
      </div>
      <p className="mt-2 flex items-center gap-1.5 truncate text-[14px] font-bold"><DietMark diet={r.diet} /> <span className="truncate">{r.name}</span></p>
      <p className="mt-0.5 flex items-center gap-2.5 text-[12px] text-muted">
        <b className="text-ink">≈ {inr(recipeCost(r))}</b>
        <span className="flex items-center gap-0.5"><Clock className="size-3" /> {r.time} min</span>
        <span className="flex items-center gap-0.5"><Dumbbell className="size-3" /> {r.nutrition.protein} g</span>
      </p>
    </Link>
  );
}
