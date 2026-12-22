"use client";

import { useState } from "react";
import { Eye, Pencil, Plus, Timer, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { CATEGORIES, PARTNERS } from "@/data/catalog";
import { useStore } from "@/lib/store";
import type { Diet, Dish, DishCategory } from "@/lib/types";
import { cn, inr } from "@/lib/utils";
import { useToast } from "@/components/providers";
import { Button, Card, DemoBadge, DietMark, EmptyState, Img, Sheet, Toggle } from "@/components/ui";

type Draft = { name: string; price: string; portion: string; prepMins: string; stock: string; protein: string; calories: string; category: DishCategory; diet: Diet; description: string };
const empty: Draft = { name: "", price: "", portion: "", prepMins: "10", stock: "20", protein: "", calories: "", category: "dal", diet: "veg", description: "" };

export default function MenuPage() {
  const toast = useToast();
  const partnerId = useStore((s) => s.activePartnerId);
  const dishesAll = useStore((s) => s.dishes);
  const updateDish = useStore((s) => s.updateDish);
  const addDish = useStore((s) => s.addDish);
  const dishes = dishesAll.filter((d) => d.partnerId === partnerId);
  const partner = PARTNERS.find((p) => p.id === partnerId)!;
  const [editing, setEditing] = useState<Dish | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});

  const open = (d: Dish | "new") => {
    setEditing(d);
    setErrors({});
    setDraft(d === "new" ? empty : {
      name: d.name, price: String(d.price), portion: d.portion, prepMins: String(d.prepMins), stock: String(d.stock),
      protein: String(d.protein), calories: String(d.calories), category: d.category, diet: d.diet, description: d.description,
    });
  };

  const save = () => {
    const e: typeof errors = {};
    const price = Number(draft.price), prep = Number(draft.prepMins), stock = Number(draft.stock), protein = Number(draft.protein || 0), cal = Number(draft.calories || 0);
    if (!draft.name.trim()) e.name = "Required";
    if (!Number.isFinite(price) || price < 10 || price > 500) e.price = "₹10 – ₹500";
    if (!draft.portion.trim()) e.portion = "e.g. 250 ml bowl";
    if (!Number.isInteger(prep) || prep < 1 || prep > 90) e.prepMins = "1 – 90 min";
    if (!Number.isInteger(stock) || stock < 0 || stock > 500) e.stock = "0 – 500";
    if (!Number.isFinite(protein) || protein < 0 || protein > 100) e.protein = "0 – 100 g";
    setErrors(e);
    if (Object.keys(e).length) return;
    const patch = { name: draft.name.trim(), price, portion: draft.portion.trim(), prepMins: prep, stock, protein, calories: cal, category: draft.category, diet: draft.diet, description: draft.description.trim() };
    if (editing === "new") {
      addDish({
        ...patch, id: `custom-${Date.now()}`, partnerId, rating: 4.5, ratingCount: 0, available: true,
        image: CATEGORIES.find((c) => c.id === draft.category)?.image ?? "/images/food/thali.jpg",
        tags: ["New"], pairsWith: "Freshly added by the kitchen", description: patch.description || "A new dish from our kitchen.",
      });
      toast(`${patch.name} added — now visible to students`);
    } else if (editing) {
      updateDish(editing.id, patch);
      toast(`${patch.name} updated`);
    }
    setEditing(null);
  };

  const field = (k: keyof Draft, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="text-[12px] font-bold uppercase tracking-wide text-muted">{label}</span>
      <input value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} className={cn("mt-1 h-11 w-full rounded-xl bg-cream px-3 text-[14px] font-semibold outline-none ring-1 focus:ring-2 focus:ring-brand-400", errors[k] ? "ring-nonveg" : "ring-line")} {...props} />
      {errors[k] && <span className="mt-0.5 block text-[12px] font-semibold text-nonveg">{errors[k]}</span>}
    </label>
  );

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">Menu, prices & portions</h1>
          <p className="text-[13.5px] text-muted">{partner.name} · changes appear in the student app immediately</p>
        </div>
        <div className="flex items-center gap-2">
          <DemoBadge />
          <Button onClick={() => open("new")}><Plus className="size-4" /> Add dish</Button>
        </div>
      </div>

      {dishes.length === 0 ? (
        <Card className="mt-6"><EmptyState icon={<UtensilsCrossed className="size-7" />} title="No dishes yet" text="Add your first dish to start receiving orders." action={<Button onClick={() => open("new")}>Add dish</Button>} /></Card>
      ) : (
        <Card className="mt-6 overflow-hidden">
          <div className="hidden grid-cols-[1fr_90px_120px_90px_90px_110px_80px] gap-3 border-b border-line bg-cream px-4 py-2.5 text-[11.5px] font-bold uppercase tracking-wide text-muted md:grid">
            <span>Dish</span><span>Price</span><span>Portion</span><span>Prep</span><span>Stock</span><span>Available</span><span />
          </div>
          <ul className="divide-y divide-line">
            {dishes.map((d) => (
              <li key={d.id} className={cn("grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 md:grid-cols-[1fr_90px_120px_90px_90px_110px_80px]", !d.available && "bg-cream/60")}>
                <div className="flex min-w-0 items-center gap-3">
                  <Img src={d.image} alt={d.name} className={cn("size-12 shrink-0 rounded-xl", !d.available && "grayscale")} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-[14.5px] font-bold"><DietMark diet={d.diet} /> <span className="truncate">{d.name}</span></p>
                    <p className="text-[12px] text-muted md:hidden">{inr(d.price)} · {d.portion} · {d.stock} left · {d.prepMins} min</p>
                    <p className="hidden text-[12px] text-muted md:block">{d.protein} g protein · {d.calories} kcal</p>
                  </div>
                </div>
                <span className="hidden text-[14px] font-extrabold tabular-nums md:block">{inr(d.price)}</span>
                <span className="hidden text-[13px] text-ink-2 md:block">{d.portion}</span>
                <span className="hidden items-center gap-1 text-[13px] text-ink-2 md:flex"><Timer className="size-3.5" /> {d.prepMins} min</span>
                <span className={cn("hidden text-[13px] font-semibold md:block", d.stock <= 8 ? "text-nonveg" : "text-ink-2")}>{d.stock}</span>
                <span className="flex items-center gap-3 md:contents">
                  <span className="flex items-center gap-2">
                    <Toggle checked={d.available} onChange={(v) => { updateDish(d.id, { available: v }); toast(v ? `${d.name} is back on the menu` : `${d.name} marked unavailable`, v ? "success" : "info"); }} label={`${d.name} available`} />
                    <span className="hidden text-[12px] font-semibold text-muted lg:inline">{d.available ? "On" : "Off"}</span>
                  </span>
                  <span className="flex gap-1">
                    <button onClick={() => open(d)} aria-label={`Edit ${d.name}`} className="grid size-9 place-items-center rounded-lg text-ink-2 ring-1 ring-line hover:bg-sand"><Pencil className="size-4" /></button>
                    <Link href={`/meal/${d.id}`} aria-label={`Preview ${d.name}`} className="grid size-9 place-items-center rounded-lg text-ink-2 ring-1 ring-line hover:bg-sand"><Eye className="size-4" /></Link>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "Add a dish" : `Edit ${editing?.name ?? ""}`} footer={
        <div className="flex gap-2"><Button variant="ghost" className="flex-1" onClick={() => setEditing(null)}>Cancel</Button><Button className="flex-1" onClick={save}>Save</Button></div>
      }>
        <div className="grid grid-cols-2 gap-3 p-5">
          <div className="col-span-2">{field("name", "Dish name", { placeholder: "e.g. Aloo Matar" })}</div>
          {field("price", "Price (₹)", { inputMode: "numeric" })}
          {field("portion", "Portion size", { placeholder: "250 ml bowl" })}
          {field("prepMins", "Prep time (min)", { inputMode: "numeric" })}
          {field("stock", "Portions today", { inputMode: "numeric" })}
          {field("protein", "Protein (g)", { inputMode: "numeric" })}
          {field("calories", "Calories (kcal)", { inputMode: "numeric" })}
          <label className="block">
            <span className="text-[12px] font-bold uppercase tracking-wide text-muted">Category</span>
            <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as DishCategory })} className="mt-1 h-11 w-full rounded-xl bg-cream px-3 text-[14px] font-semibold ring-1 ring-line">
              {CATEGORIES.filter((c) => c.id !== "all").map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-[12px] font-bold uppercase tracking-wide text-muted">Type</span>
            <select value={draft.diet} onChange={(e) => setDraft({ ...draft, diet: e.target.value as Diet })} className="mt-1 h-11 w-full rounded-xl bg-cream px-3 text-[14px] font-semibold ring-1 ring-line">
              <option value="veg">Vegetarian</option><option value="egg">Egg</option><option value="nonveg">Non-vegetarian</option>
            </select>
          </label>
          <label className="col-span-2 block">
            <span className="text-[12px] font-bold uppercase tracking-wide text-muted">Description</span>
            <textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value.slice(0, 200) })} rows={2} className="mt-1 w-full rounded-xl bg-cream p-3 text-[14px] outline-none ring-1 ring-line focus:ring-2 focus:ring-brand-400" />
          </label>
        </div>
      </Sheet>
    </div>
  );
}
