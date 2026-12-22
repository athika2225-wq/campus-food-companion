"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowDownUp, ChevronDown, ChevronLeft, Clock, MapPin, SearchX, ShieldCheck, X } from "lucide-react";
import { CATEGORIES, PARTNERS, PRICE_FILTERS, PROTEIN_FILTERS } from "@/data/catalog";
import { useStore } from "@/lib/store";
import type { Diet, DishCategory } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DishRow } from "@/components/dish";
import { Badge, Button, Chip, DemoBadge, DietMark, EmptyState, Img, Rating, Sheet } from "@/components/ui";

type Sort = "relevance" | "price-asc" | "protein" | "rating" | "popular";
const SORTS: { id: Sort; label: string }[] = [
  { id: "relevance", label: "Relevance" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "protein", label: "Protein: high to low" },
  { id: "rating", label: "Rating" },
  { id: "popular", label: "Most ordered" },
];

export function MealBrowser() {
  const sp = useSearchParams();
  // re-initialise filters whenever the query string changes (routes stay mounted between visits)
  return <Browser key={sp.toString()} sp={sp} />;
}

function Browser({ sp }: { sp: URLSearchParams }) {
  const dishes = useStore((s) => s.dishes);
  const partnerId = sp.get("partner");
  const partner = PARTNERS.find((p) => p.id === partnerId);

  const [category, setCategory] = useState<DishCategory | "all">((sp.get("category") as DishCategory) ?? "all");
  const [diet, setDiet] = useState<Diet | "all">("all");
  const [price, setPrice] = useState<string>(sp.get("price") ?? "any");
  const [protein, setProtein] = useState<string>("any");
  const [sort, setSort] = useState<Sort>((sp.get("sort") as Sort) ?? "relevance");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);

  const results = useMemo(() => {
    const maxPrice = PRICE_FILTERS.find((p) => p.id === price)?.max ?? Infinity;
    const minProtein = PROTEIN_FILTERS.find((p) => p.id === protein)?.min ?? 0;
    const list = dishes.filter(
      (d) =>
        (!partnerId || d.partnerId === partnerId) &&
        (category === "all" || d.category === category) &&
        (diet === "all" || d.diet === diet) &&
        d.price <= maxPrice &&
        d.protein >= minProtein &&
        (!availableOnly || (d.available && d.stock > 0)),
    );
    const avail = (x: (typeof list)[number]) => (x.available && x.stock > 0 ? 0 : 1);
    const sorters: Record<Sort, (a: (typeof list)[number], b: (typeof list)[number]) => number> = {
      relevance: (a, b) => avail(a) - avail(b) || b.rating * 10 + b.ratingCount / 200 - (a.rating * 10 + a.ratingCount / 200),
      "price-asc": (a, b) => avail(a) - avail(b) || a.price - b.price,
      protein: (a, b) => avail(a) - avail(b) || b.protein - a.protein,
      rating: (a, b) => avail(a) - avail(b) || b.rating - a.rating,
      popular: (a, b) => avail(a) - avail(b) || b.ratingCount - a.ratingCount,
    };
    return [...list].sort(sorters[sort]);
  }, [dishes, partnerId, category, diet, price, protein, sort, availableOnly]);

  const activeCount = [diet !== "all", price !== "any", protein !== "any", availableOnly, category !== "all"].filter(Boolean).length;
  const clear = () => { setDiet("all"); setPrice("any"); setProtein("any"); setAvailableOnly(false); setCategory("all"); };

  return (
    <div className="px-4 pb-8 pt-4">
      <div className="flex items-center gap-2">
        <Link href="/home" className="grid size-9 place-items-center rounded-full bg-white shadow-card ring-1 ring-line" aria-label="Back"><ChevronLeft className="size-5" /></Link>
        <div className="flex-1">
          <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">Complete My Meal</h1>
          <p className="text-[12.5px] text-muted">Individual portions · free hostel pickup</p>
        </div>
        <DemoBadge text="Demo prices" />
      </div>

      {partner && (
        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-card ring-1 ring-line/70">
          <Img src={partner.image} alt={partner.name} className="size-16 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="font-extrabold">{partner.name}</p>
            <p className="text-[12.5px] text-muted">{partner.cook} · {partner.area}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Rating value={partner.rating} count={partner.ratingCount} />
              <Badge tone="green"><ShieldCheck className="size-3" /> FSSAI verified · Hygiene {partner.hygieneScore}/5</Badge>
            </div>
          </div>
          <Link href="/meal" aria-label="Show all partners" className="grid size-8 place-items-center rounded-full bg-sand"><X className="size-4" /></Link>
        </div>
      )}

      {/* Categories */}
      <div className="no-scrollbar -mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-1">
        {CATEGORIES.map((c) => (
          <button key={c.id} onClick={() => setCategory(c.id)} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5" aria-pressed={category === c.id}>
            <span className={cn("overflow-hidden rounded-full ring-2 transition", category === c.id ? "ring-brand-500" : "ring-transparent")}>
              <Img src={c.image} alt="" className="size-16" />
            </span>
            <span className={cn("text-[12.5px] font-semibold", category === c.id ? "text-brand-600" : "text-ink-2")}>{c.label}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="no-scrollbar sticky top-16 z-30 -mx-4 mt-4 flex gap-2 overflow-x-auto bg-cream/95 px-4 py-2.5 backdrop-blur">
        <Chip onClick={() => setSortOpen(true)} active={sort !== "relevance"}>
          <ArrowDownUp className="size-3.5" /> {sort === "relevance" ? "Sort" : SORTS.find((s) => s.id === sort)!.label} <ChevronDown className="size-3.5" />
        </Chip>
        {(["veg", "egg", "nonveg"] as Diet[]).map((d) => (
          <Chip key={d} active={diet === d} onClick={() => setDiet(diet === d ? "all" : d)}>
            <DietMark diet={d} /> {d === "veg" ? "Pure veg" : d === "egg" ? "Egg" : "Non-veg"}
          </Chip>
        ))}
        {PRICE_FILTERS.slice(1).map((p) => (
          <Chip key={p.id} active={price === p.id} onClick={() => setPrice(price === p.id ? "any" : p.id)}>{p.label}</Chip>
        ))}
        {PROTEIN_FILTERS.slice(1).map((p) => (
          <Chip key={p.id} active={protein === p.id} onClick={() => setProtein(protein === p.id ? "any" : p.id)}>Protein {p.label}</Chip>
        ))}
        <Chip active={availableOnly} onClick={() => setAvailableOnly(!availableOnly)}><Clock className="size-3.5" /> Available now</Chip>
        {activeCount > 0 && <Chip onClick={clear} className="text-brand-600"><X className="size-3.5" /> Clear ({activeCount})</Chip>}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <p className="text-[13px] font-semibold text-muted">{results.length} dish{results.length === 1 ? "" : "es"}</p>
        <p className="flex items-center gap-1 text-[12px] text-muted"><MapPin className="size-3.5 text-brand-500" /> Delivered to your hostel pickup point</p>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={<SearchX className="size-7" />}
          title="No dishes match these filters"
          text="Try removing a filter — or check CookSmart for something you can make yourself."
          action={<Button onClick={clear}>Clear filters</Button>}
        />
      ) : (
        <div className="grid gap-x-10 md:grid-cols-2">
          {results.map((d) => (
            <div key={d.id} className="border-b border-dashed border-line">
              <DishRow dish={d} />
            </div>
          ))}
        </div>
      )}

      <Sheet open={sortOpen} onClose={() => setSortOpen(false)} title="Sort by">
        <div className="p-2">
          {SORTS.map((s) => (
            <button key={s.id} onClick={() => { setSort(s.id); setSortOpen(false); }} className="flex w-full items-center justify-between rounded-xl px-4 py-3.5 text-left text-[15px] font-semibold hover:bg-sand">
              {s.label}
              <span className={cn("grid size-5 place-items-center rounded-full ring-2", sort === s.id ? "ring-brand-500" : "ring-line")}>
                {sort === s.id && <span className="size-2.5 rounded-full bg-brand-500" />}
              </span>
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
