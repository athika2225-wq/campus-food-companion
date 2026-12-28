"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowRight, BadgeIndianRupee, Check, ChefHat, ChevronLeft, Clock, CookingPot, Dumbbell, Flame, Gauge, Info, PiggyBank,
  Plus, Repeat, SearchX, ShoppingBasket, Sparkles, Timer, TrendingDown,
} from "lucide-react";
import { PRODUCT_MAP } from "@/data/grocery";
import { RECIPE_MAP } from "@/data/recipes";
import { cheaperAlternative, findCheaperByProtein, fmtQty, groceryBasket, label, recipeCost, recipeCostLines, recommend, servingsFromPacks } from "@/lib/cooksmart";
import { useStore } from "@/lib/store";
import { cn, inr } from "@/lib/utils";
import { useToast } from "@/components/providers";
import { Badge, Button, Card, DemoBadge, EmptyState, Img, LinkButton, QtyStepper, Toggle } from "@/components/ui";

const PANTRY = new Set(["masala-100", "oil-200", "oil-1l"]);

export function RecipeDetail({ id }: { id: string }) {
  const recipe = RECIPE_MAP[id];
  const router = useRouter();
  const [tab, setTab] = useState<"recipe" | "shop">("recipe");

  if (!recipe) {
    return <EmptyState icon={<SearchX className="size-7" />} title="Recipe not found" text="Try another recommendation." action={<LinkButton href="/cooksmart">Back to CookSmart</LinkButton>} />;
  }
  const cost = recipeCost(recipe);

  return (
    <div className="pb-28 md:pb-10">
      <div className="md:px-4 md:pt-6">
        <div className="relative overflow-hidden md:rounded-[28px]">
          <Img src={recipe.image} alt={recipe.name} label={recipe.name} className="aspect-[16/10] w-full md:aspect-[21/8]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <button onClick={() => router.back()} aria-label="Back" className="absolute left-4 top-4 grid size-10 place-items-center rounded-full bg-white/95 shadow-card"><ChevronLeft className="size-5" /></button>
          <DemoBadge className="absolute right-4 top-4 bg-white/95" text="Demo prices" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <div className="flex flex-wrap gap-1.5">
              {recipe.tags.map((t) => <span key={t} className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold backdrop-blur">{t}</span>)}
            </div>
            <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-tight md:text-4xl">{recipe.name}</h1>
            <p className="mt-1 max-w-xl text-[14px] text-white/85">{recipe.description}</p>
          </div>
        </div>
      </div>

      <div className="px-4">
        <div className="mt-4 grid grid-cols-4 gap-2">
          <Fact icon={<BadgeIndianRupee className="size-4" />} v={inr(cost)} l="per serving" />
          <Fact icon={<Timer className="size-4" />} v={`${recipe.time} min`} l="total time" />
          <Fact icon={<Dumbbell className="size-4" />} v={`${recipe.nutrition.protein} g`} l="protein" />
          <Fact icon={<Gauge className="size-4" />} v={recipe.difficulty} l="difficulty" />
        </div>

        <div className="sticky top-16 z-30 -mx-4 mt-5 bg-cream/95 px-4 py-2 backdrop-blur">
          <div className="flex rounded-2xl bg-white p-1 shadow-card ring-1 ring-line">
            {([["recipe", "Recipe & budget", ChefHat], ["shop", "Shop ingredients", ShoppingBasket]] as const).map(([t, l, I]) => (
              <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={cn("flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-[14px] font-bold transition", tab === t ? "bg-ink text-white" : "text-muted hover:text-ink")}>
                <I className="size-4" /> {l}
              </button>
            ))}
          </div>
        </div>

        {tab === "recipe" ? <RecipeTab id={id} onShop={() => setTab("shop")} /> : <ShopTab id={id} />}
      </div>

      {tab === "recipe" && (
        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-line bg-white p-3 md:hidden">
          <Button size="lg" className="w-full" onClick={() => { setTab("shop"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
            <ShoppingBasket className="size-5" /> Shop ingredients
          </Button>
        </div>
      )}
    </div>
  );
}

function RecipeTab({ id, onShop }: { id: string; onShop: () => void }) {
  const recipe = RECIPE_MAP[id];
  const prefs = useStore((s) => s.prefs);
  const [done, setDone] = useState<number[]>([]);
  const lines = recipeCostLines(recipe);
  const cost = recipeCost(recipe);
  const maxLine = Math.max(...lines.map((l) => l.cost));
  const why = useMemo(() => {
    const { matches, near } = recommend(prefs);
    return [...matches, ...near].find((r) => r.recipe.id === id);
  }, [prefs, id]);
  const cheaper = cheaperAlternative(recipe);
  const fallback = !cheaper ? findCheaperByProtein(recipe) : undefined;
  const n = recipe.nutrition;

  return (
    <div className="mt-4 grid gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_400px]">
      <div className="space-y-5">
        {why && why.reasons.length > 0 && (
          <Card className="p-4">
            <p className="flex items-center gap-2 text-[13px] font-extrabold text-brand-700"><Sparkles className="size-4" /> Why this matches you</p>
            <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {why.reasons.map((r) => <li key={r} className="flex items-start gap-1.5 text-[13px] text-ink-2"><Check className="mt-0.5 size-3.5 shrink-0 text-veg" strokeWidth={3} /> {r}</li>)}
              {why.gaps.map((g) => <li key={g} className="flex items-start gap-1.5 text-[13px] font-semibold text-amber-700"><Info className="mt-0.5 size-3.5 shrink-0" /> {g}</li>)}
            </ul>
          </Card>
        )}

        {/* Ingredients & cost breakdown */}
        <Card className="p-5">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-lg font-extrabold">Ingredients & cost</h2>
              <p className="text-[12.5px] text-muted">1 serving · cost of what you actually use</p>
            </div>
            <p className="text-right"><span className="block text-2xl font-extrabold">{inr(cost)}</span><span className="text-[11px] font-semibold text-faint">per serving</span></p>
          </div>
          <ul className="mt-4 space-y-3">
            {lines.sort((a, b) => b.cost - a.cost).map((l) => (
              <li key={l.product.id}>
                <div className="flex items-center justify-between gap-3 text-[14px]">
                  <span className="min-w-0">
                    <b>{l.product.name.replace(/ \(.*\)/, "")}</b>
                    <span className="text-muted"> · {fmtQty(l.qty, l.unit)}{l.note ? `, ${l.note}` : ""}</span>
                  </span>
                  <span className="shrink-0 font-bold tabular-nums">{inr(l.cost, l.cost < 10 ? 1 : 0)}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sand">
                  <div className="h-full rounded-full bg-brand-400" style={{ width: `${(l.cost / maxLine) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-start gap-1.5 text-[12px] text-muted"><Info className="mt-0.5 size-3.5 shrink-0" /> Per-serving cost is pro-rated from demo pack prices. Salt and water are not counted.</p>
        </Card>

        {/* Steps */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold">Method</h2>
            <p className="flex items-center gap-3 text-[12.5px] font-semibold text-muted">
              <span className="flex items-center gap-1"><Clock className="size-3.5" /> {recipe.time} min</span>
              <span className="flex items-center gap-1"><CookingPot className="size-3.5" /> {recipe.equipment.length ? recipe.equipment.map(label.equipment).join(" / ") : "No equipment"}</span>
            </p>
          </div>
          <ol className="mt-4 space-y-3">
            {recipe.steps.map((s, i) => {
              const checked = done.includes(i);
              return (
                <li key={i}>
                  <button onClick={() => setDone(checked ? done.filter((x) => x !== i) : [...done, i])} className="flex w-full items-start gap-3 text-left">
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-extrabold transition", checked ? "bg-veg text-white" : "bg-brand-50 text-brand-700")}>
                      {checked ? <Check className="size-4" strokeWidth={3} /> : i + 1}
                    </span>
                    <span className={cn("pt-0.5 text-[14.5px] leading-relaxed", checked ? "text-faint line-through" : "text-ink-2")}>{s}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          {done.length === recipe.steps.length && <p className="animate-pop mt-4 rounded-xl bg-emerald-50 p-3 text-center text-[14px] font-bold text-emerald-800">Done! Enjoy your {inr(cost)} meal.</p>}
        </Card>
      </div>

      <div className="space-y-5">
        {/* Cheaper */}
        <Card className="overflow-hidden">
          <div className="bg-emerald-600 px-5 py-3 text-white">
            <p className="flex items-center gap-2 text-[15px] font-extrabold"><TrendingDown className="size-5" /> Make this meal cheaper</p>
          </div>
          {cheaper ? (
            <div className="p-5">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
                <div className="rounded-2xl bg-cream p-3">
                  <p className="line-clamp-2 text-[12.5px] font-semibold text-muted">{recipe.name}</p>
                  <p className="mt-1 text-xl font-extrabold text-ink-2 line-through decoration-2">{inr(cheaper.cost)}</p>
                </div>
                <ArrowRight className="size-5 text-emerald-600" />
                <div className="rounded-2xl bg-emerald-50 p-3 ring-2 ring-emerald-500">
                  <p className="line-clamp-2 text-[12.5px] font-semibold text-emerald-800">{cheaper.alt.name}</p>
                  <p className="mt-1 text-xl font-extrabold text-emerald-700">{inr(cheaper.altCost)}</p>
                </div>
              </div>
              <p className="mt-4 text-center text-[15px] font-extrabold text-emerald-700">
                Save {inr(cheaper.saving)} per meal ({cheaper.savingPct}%)
              </p>
              <p className="text-center text-[12.5px] text-muted">≈ {inr(cheaper.monthlySaving)}/month if you cook it 3× a week · protein {cheaper.proteinDelta >= 0 ? "+" : ""}{cheaper.proteinDelta} g</p>
              {recipe.substitutions && (
                <div className="mt-4 space-y-2">
                  <p className="text-[12px] font-bold uppercase tracking-wide text-faint">Substitutions</p>
                  {recipe.substitutions.map((s) => (
                    <div key={s.from} className="rounded-xl bg-cream p-3 text-[13px]">
                      <p className="flex flex-wrap items-center gap-1.5 font-bold"><span className="text-ink-2 line-through">{s.from}</span> <Repeat className="size-3.5 text-emerald-600" /> <span className="text-emerald-700">{s.to}</span></p>
                      <p className="mt-0.5 text-muted">{s.why}</p>
                    </div>
                  ))}
                </div>
              )}
              <LinkButton href={`/recipes/${cheaper.alt.id}`} variant="dark" className="mt-4 w-full">Switch to {cheaper.alt.name} <ArrowRight className="size-4" /></LinkButton>
            </div>
          ) : fallback ? (
            <div className="p-5 text-[13.5px] text-ink-2">
              <p><b>{fallback.name}</b> gives at least 70% of the protein for <b className="text-emerald-700">{inr(recipeCost(fallback))}</b> — saving {inr(cost - recipeCost(fallback))}.</p>
              <LinkButton href={`/recipes/${fallback.id}`} variant="dark" size="sm" className="mt-3">View {fallback.name}</LinkButton>
            </div>
          ) : (
            <div className="flex items-start gap-3 p-5 text-[13.5px] text-ink-2">
              <PiggyBank className="size-6 shrink-0 text-emerald-600" />
              <p>This is already one of the most budget-friendly options for its protein. Tip: buy the larger pack of staples to cut cost per serving further.</p>
            </div>
          )}
        </Card>

        {/* Nutrition */}
        <Card className="p-5">
          <h2 className="text-lg font-extrabold">Nutrition <span className="text-[12px] font-semibold text-faint">per serving, approx.</span></h2>
          <div className="mt-3 grid grid-cols-5 gap-2 text-center">
            {[["Protein", n.protein, "g"], ["Carbs", n.carbs, "g"], ["Fat", n.fat, "g"], ["Fibre", n.fibre, "g"], ["Energy", n.calories, "kcal"]].map(([k, v, u]) => (
              <div key={k as string} className="rounded-xl bg-cream py-2.5">
                <p className="text-[15px] font-extrabold">{v}<span className="text-[10px] font-semibold text-muted">{u}</span></p>
                <p className="text-[10.5px] font-semibold text-muted">{k}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full">
            {(() => {
              const pc = n.protein * 4, cc = n.carbs * 4, fc = n.fat * 9, t = pc + cc + fc;
              return (<>
                <span className="bg-brand-500" style={{ width: `${(pc / t) * 100}%` }} title="Protein" />
                <span className="bg-amber-300" style={{ width: `${(cc / t) * 100}%` }} title="Carbs" />
                <span className="bg-sky-400" style={{ width: `${(fc / t) * 100}%` }} title="Fat" />
              </>);
            })()}
          </div>
          <p className="mt-2 flex gap-3 text-[11px] font-semibold text-muted">
            <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-brand-500" /> Protein</span>
            <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-amber-300" /> Carbs</span>
            <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-sky-400" /> Fat</span>
            <span className="ml-auto flex items-center gap-1"><Flame className="size-3" /> {Math.round((n.protein / (cost / 10)) * 10) / 10} g protein / ₹10</span>
          </p>
        </Card>

        <Button size="lg" className="hidden w-full md:flex" onClick={() => { onShop(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          <ShoppingBasket className="size-5" /> Shop ingredients
        </Button>
      </div>
    </div>
  );
}

function ShopTab({ id }: { id: string }) {
  const recipe = RECIPE_MAP[id];
  const toast = useToast();
  const grocery = useStore((s) => s.grocery);
  const addGrocery = useStore((s) => s.addGrocery);
  const setGroceryQty = useStore((s) => s.setGroceryQty);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [havePantry, setHavePantry] = useState(false);

  const basket = groceryBasket(recipe, overrides);
  const shown = basket.filter((b) => !(havePantry && PANTRY.has(b.product.id)));
  const consumption = Math.round(basket.reduce((s, b) => s + b.cost, 0));
  const purchase = shown.reduce((s, b) => s + b.purchaseCost, 0);
  const qtyOf = (pid: string) => grocery.find((g) => g.productId === pid)?.qty ?? 0;
  const allAdded = shown.every((b) => qtyOf(b.product.id) >= b.packs);
  const basketTotal = grocery.reduce((s, g) => s + (PRODUCT_MAP[g.productId]?.price ?? 0) * g.qty, 0);
  const basketCount = grocery.reduce((s, g) => s + g.qty, 0);
  const repeats = servingsFromPacks(recipe);

  const addAll = () => {
    let added = 0;
    for (const b of shown) {
      const missing = b.packs - qtyOf(b.product.id);
      if (missing > 0) { addGrocery(b.product.id, missing, recipe.id); added += missing; }
    }
    toast(added ? `${added} pack${added > 1 ? "s" : ""} added to grocery basket` : "Everything is already in your basket", added ? "success" : "info");
  };

  return (
    <div className="mt-4 grid gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_380px]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold">Get ingredients delivered</h2>
            <p className="text-[12.5px] text-muted">Instamart-style simulation · est. 10–15 min to your hostel gate</p>
          </div>
          <DemoBadge text="Simulated grocery" />
        </div>
        <LinkButton href={`/recipes/${id}/instamart`} size="lg" className="mt-3 w-full"><ShoppingBasket className="size-5" /> Shop ingredients on Instamart</LinkButton>
        <p className="mt-1.5 text-center text-[12px] text-muted">The next page says whether its products are simulated or live from Swiggy. Everything below is demo data.</p>
        <label className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-line">
          <span className="text-[13.5px] font-semibold">I already have oil & masala at home</span>
          <Toggle checked={havePantry} onChange={setHavePantry} label="I already have oil and masala" />
        </label>

        <div className="mt-3 space-y-3">
          {basket.map((b, idx) => {
            const base = PRODUCT_MAP[recipe.ingredients[idx].productId];
            const options = [base, ...base.alternatives.map((a) => PRODUCT_MAP[a])].filter(Boolean);
            const skipped = havePantry && PANTRY.has(b.product.id);
            const q = qtyOf(b.product.id);
            return (
              <Card key={b.product.id} className={cn("p-3.5", skipped && "opacity-50")}>
                <div className="flex gap-3">
                  <Img src={b.product.image} alt={b.product.name} label={b.product.name.split(" ")[0]} className="size-20 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-faint">{b.product.brand}</p>
                    <p className="text-[14.5px] font-bold leading-snug">{b.product.name}</p>
                    <p className="text-[12.5px] text-muted">{b.product.packLabel}</p>
                    <p className="mt-1 text-[14px] font-extrabold">{inr(b.product.price)} {b.product.mrp > b.product.price && <s className="ml-1 text-[12px] font-semibold text-faint">{inr(b.product.mrp)}</s>}</p>
                  </div>
                  <div className="flex flex-col items-end justify-between">
                    {skipped ? <Badge>You have it</Badge> : <QtyStepper size="sm" qty={q} onChange={(n) => (q === 0 ? addGrocery(b.product.id, n, recipe.id) : setGroceryQty(b.product.id, n))} max={20} />}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-cream p-2.5 text-[12px]">
                  <div><p className="font-semibold text-muted">Recipe needs</p><p className="font-extrabold">{fmtQty(b.qty, b.unit)}</p></div>
                  <div><p className="font-semibold text-muted">Recipe uses</p><p className="font-extrabold">{inr(b.cost, b.cost < 10 ? 1 : 0)}</p></div>
                  <div><p className="font-semibold text-muted">Left over</p><p className="font-extrabold">{b.leftover > 0 ? fmtQty(b.leftover, b.unit) : "—"}</p></div>
                </div>
                {options.length > 1 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11.5px] font-bold text-faint">Alternatives:</span>
                    {options.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => setOverrides((x) => ({ ...x, [base.id]: o.id }))}
                        aria-pressed={o.id === b.product.id}
                        className={cn("rounded-lg px-2 py-1 text-[11.5px] font-bold ring-1 transition", o.id === b.product.id ? "bg-ink text-white ring-ink" : "bg-white text-ink-2 ring-line hover:ring-ink/30")}
                      >
                        {o.name.replace("Fresh Malai ", "").replace(" (Value)", "")} {o.packLabel} · {inr(o.price)}
                      </button>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 lg:sticky lg:top-36 lg:self-start">
        <Card className="p-5">
          <h3 className="font-extrabold">Cost: recipe vs. shopping</h3>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-brand-50 p-3">
              <p className="text-[11.5px] font-bold text-brand-700">Recipe consumption cost</p>
              <p className="text-2xl font-extrabold">{inr(consumption)}</p>
              <p className="text-[11px] text-muted">what one serving uses</p>
            </div>
            <div className="rounded-2xl bg-sand p-3">
              <p className="text-[11.5px] font-bold text-ink-2">Pack purchase cost</p>
              <p className="text-2xl font-extrabold">{inr(purchase)}</p>
              <p className="text-[11px] text-muted">full packs you must buy</p>
            </div>
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[12.5px] text-ink-2">
            <Info className="mt-0.5 size-3.5 shrink-0 text-brand-500" />
            <span>
              Packs come in fixed sizes, so you pay {inr(purchase)} upfront.{" "}
              {repeats > 1 ? <>The packs are enough to cook this <b>{repeats}×</b> in total.</> : <>Leftover ingredients carry over to your next meals.</>}
            </span>
          </p>
          <Button size="lg" className="mt-4 w-full" onClick={addAll} variant={allAdded ? "secondary" : "primary"}>
            {allAdded ? <><Check className="size-5" /> All ingredients in basket</> : <><Plus className="size-5" /> Add all ingredients · {inr(purchase)}</>}
          </Button>
        </Card>

        {basketCount > 0 && (
          <Link href="/groceries" className="animate-pop flex items-center justify-between rounded-2xl bg-veg px-4 py-3.5 text-white shadow-lift">
            <span>
              <span className="block text-[14px] font-extrabold">Grocery basket · {basketCount} pack{basketCount > 1 ? "s" : ""}</span>
              <span className="block text-[12px] text-white/80">Total {inr(basketTotal)} · view & checkout</span>
            </span>
            <ArrowRight className="size-5" />
          </Link>
        )}
      </div>
    </div>
  );
}

function Fact({ icon, v, l }: { icon: React.ReactNode; v: string; l: string }) {
  return (
    <div className="rounded-2xl bg-white p-2.5 text-center shadow-card ring-1 ring-line/70">
      <span className="mx-auto grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-600">{icon}</span>
      <p className="mt-1 text-[14px] font-extrabold leading-tight">{v}</p>
      <p className="text-[10.5px] font-semibold text-muted">{l}</p>
    </div>
  );
}

