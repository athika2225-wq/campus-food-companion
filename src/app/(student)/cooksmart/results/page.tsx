"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Check, ChefHat, ChevronLeft, Clock, Dumbbell, Gauge, Pencil, ShoppingBasket, SlidersHorizontal, Sparkles, Wallet } from "lucide-react";
import { DIETS, label, recommend, type Recommendation } from "@/lib/cooksmart";
import { useStore } from "@/lib/store";
import { cn, inr } from "@/lib/utils";
import { Badge, DemoBadge, DietMark, EmptyState, Img, LinkButton, Skeleton } from "@/components/ui";

export default function ResultsPage() {
  const prefs = useStore((s) => s.prefs);
  const prefsKey = JSON.stringify(prefs);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = loadedKey !== prefsKey;
  const { matches, near } = useMemo(() => recommend(prefs), [prefs]);

  useEffect(() => {
    // brief "matching" state so the recommendation step reads as a deliberate computation
    const t = setTimeout(() => setLoadedKey(prefsKey), 650);
    return () => clearTimeout(t);
  }, [prefsKey]);

  const band = label.budget(prefs.budget);
  const summary = [
    band.label,
    DIETS.find((d) => d.id === prefs.diet)!.label,
    label.goal(prefs.goal),
    prefs.equipment.map(label.equipment).join(" + "),
    prefs.time === 30 ? "20–30 min" : `${prefs.time} min`,
    label.mode(prefs.mode),
  ];

  return (
    <div className="px-4 pb-10 pt-4">
      <div className="flex items-center gap-2">
        <Link href="/cooksmart" className="grid size-9 place-items-center rounded-full bg-white shadow-card ring-1 ring-line" aria-label="Back"><ChevronLeft className="size-5" /></Link>
        <h1 className="flex-1 text-xl font-extrabold tracking-tight md:text-2xl">Your CookSmart meals</h1>
        <DemoBadge text="Demo prices" />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <SlidersHorizontal className="mr-1 size-4 text-faint" />
        {summary.map((s) => <span key={s} className="rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-ink-2 ring-1 ring-line">{s}</span>)}
        <Link href="/cooksmart" className="ml-1 inline-flex items-center gap-1 text-[12.5px] font-bold text-brand-600"><Pencil className="size-3.5" /> Edit</Link>
      </div>

      {loading ? (
        <div className="mt-6 space-y-4" aria-busy="true">
          <p className="flex items-center gap-2 text-sm font-semibold text-muted"><Sparkles className="size-4 animate-pulse text-brand-500" /> Matching {prefs.diet === "veg" ? "vegetarian " : ""}recipes to your budget, equipment and time…</p>
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 w-full rounded-3xl" />)}
        </div>
      ) : (
        <>
          {matches.length > 0 ? (
            <>
              <p className="mt-5 text-[14px] text-ink-2"><b>{matches.length} recipe{matches.length > 1 ? "s" : ""}</b> match all your preferences, ranked for <b>{label.goal(prefs.goal).toLowerCase()}</b>.</p>
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                {matches.map((r, i) => <RecCard key={r.recipe.id} rec={r} top={i === 0} />)}
              </div>
            </>
          ) : (
            <EmptyState
              icon={<ChefHat className="size-7" />}
              title="No exact matches"
              text="Nothing fits every preference. Try a higher budget, more time, or add a piece of equipment. Close matches are below."
              action={<LinkButton href="/cooksmart">Adjust preferences</LinkButton>}
            />
          )}

          {near.length > 0 && (
            <section className="mt-10">
              <h2 className="text-lg font-extrabold">Almost a match</h2>
              <p className="text-[13px] text-muted">Each misses exactly one preference — shown so you know your options.</p>
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                {near.map((r) => <RecCard key={r.recipe.id} rec={r} />)}
              </div>
            </section>
          )}

          <Link href="/meal" className="mt-10 flex items-center gap-4 rounded-3xl bg-brand-50 p-5 ring-1 ring-brand-100">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-500 text-white"><Wallet className="size-6" /></span>
            <div className="flex-1">
              <p className="font-extrabold">Not in the mood to cook?</p>
              <p className="text-[13px] text-ink-2">Order a ready portion from a verified home cook — Paneer Bhurji ₹65, Egg Bhurji ₹40.</p>
            </div>
          </Link>
        </>
      )}
    </div>
  );
}

function RecCard({ rec, top }: { rec: Recommendation; top?: boolean }) {
  const r = rec.recipe;
  const near = rec.gaps.length > 0;
  return (
    <Link href={`/recipes/${r.id}`} className={cn("group flex flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 transition hover:shadow-lift sm:flex-row", top ? "ring-2 ring-brand-400" : "ring-line/70")}>
      <div className="relative sm:w-48 sm:shrink-0">
        <Img src={r.image} alt={r.name} label={r.name} className="aspect-[16/9] h-full w-full transition duration-500 group-hover:scale-105 sm:aspect-auto" />
        {top && <Badge tone="brand" className="absolute left-3 top-3 bg-brand-500 text-white"><Sparkles className="size-3" /> Best match</Badge>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[16px] font-extrabold"><DietMark diet={r.diet} /> {r.name}</p>
            <p className="mt-0.5 line-clamp-1 text-[12.5px] text-muted">{r.description}</p>
          </div>
          <div className="text-right">
            <p className="text-xl font-extrabold tracking-tight">{inr(rec.cost)}</p>
            <p className="text-[10.5px] font-semibold text-faint">est. per serving</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Spec icon={<Clock className="size-3.5" />} v={`${r.time} min`} />
          <Spec icon={<Dumbbell className="size-3.5" />} v={`${r.nutrition.protein} g protein`} />
          <Spec icon={<Gauge className="size-3.5" />} v={r.difficulty} />
        </div>
        <p className="mt-3 text-[11.5px] font-semibold text-faint">
          <ShoppingBasket className="mr-1 inline size-3.5" />
          {r.ingredients.length} ingredients · {r.mode === "ready-to-eat" ? "Ready-to-eat" : r.mode === "ready-to-cook" ? "Ready-to-cook" : "From scratch"}
        </p>
        <ul className="mt-2 space-y-1">
          {rec.gaps.map((g) => (
            <li key={g} className="flex items-start gap-1.5 text-[12.5px] font-semibold text-amber-700"><AlertCircle className="mt-0.5 size-3.5 shrink-0" /> {g}</li>
          ))}
          {rec.reasons.slice(0, near ? 2 : 3).map((x) => (
            <li key={x} className="flex items-start gap-1.5 text-[12.5px] text-ink-2"><Check className="mt-0.5 size-3.5 shrink-0 text-veg" strokeWidth={3} /> {x}</li>
          ))}
        </ul>
      </div>
    </Link>
  );
}

function Spec({ icon, v }: { icon: React.ReactNode; v: string }) {
  return <span className="flex items-center justify-center gap-1 rounded-lg bg-cream px-1.5 py-1.5 text-[11.5px] font-bold text-ink-2">{icon} {v}</span>;
}
