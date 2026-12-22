"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChefHat, Clock, Cookie, CookingPot, Drumstick, Egg, Flame, Leaf, Microwave, Salad, Scale, Sparkles, Timer, Wallet, Zap } from "lucide-react";
import { BUDGETS, DIETS, EQUIPMENT, GOALS, MODES, TIMES } from "@/lib/cooksmart";
import { useStore } from "@/lib/store";
import type { Equipment, Preferences } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button, DemoBadge } from "@/components/ui";

const STEPS = ["Budget", "Diet", "Goal", "Equipment", "Time", "Style"] as const;

const ICONS = {
  diet: { veg: Leaf, egg: Egg, nonveg: Drumstick },
  goal: { "high-protein": Zap, balanced: Scale, healthy: Salad, filling: Cookie },
  equipment: { induction: CookingPot, gas: Flame, microwave: Microwave, kettle: Cookie, none: Sparkles },
} as const;

export default function CookSmartWizard() {
  const router = useRouter();
  const saved = useStore((s) => s.prefs);
  const setPrefs = useStore((s) => s.setPrefs);
  const [p, setP] = useState<Preferences>(saved);
  const [step, setStep] = useState(0);
  const set = <K extends keyof Preferences>(k: K, v: Preferences[K]) => setP((x) => ({ ...x, [k]: v }));

  const toggleEq = (e: Equipment) => {
    setP((x) => {
      if (e === "none") return { ...x, equipment: ["none"] };
      const cur = x.equipment.filter((q) => q !== "none");
      const next = cur.includes(e) ? cur.filter((q) => q !== e) : [...cur, e];
      return { ...x, equipment: next.length ? next : ["none"] };
    });
  };

  const submit = () => {
    setPrefs(p);
    router.push("/cooksmart/results");
  };
  const last = step === STEPS.length - 1;

  return (
    <div className="px-4 pb-36 pt-5 md:pb-10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-brand-600"><ChefHat className="size-4" /> CookSmart</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">Plan a meal that fits your budget</h1>
          <p className="mt-1 text-[14px] text-muted">Six quick questions. Recommendations come from a curated recipe dataset — no external AI.</p>
        </div>
        <DemoBadge className="shrink-0" />
      </div>

      {/* Progress */}
      <div className="mt-6 flex gap-1.5">
        {STEPS.map((s, i) => (
          <button key={s} onClick={() => setStep(i)} className="flex-1 text-left" aria-label={`Go to ${s}`}>
            <span className={cn("block h-1.5 rounded-full transition", i <= step ? "bg-brand-500" : "bg-sand")} />
            <span className={cn("mt-1.5 hidden text-[11px] font-bold sm:block", i === step ? "text-ink" : "text-faint")}>{s}</span>
          </button>
        ))}
      </div>

      <div className="mx-auto mt-6 max-w-2xl">
        <div key={step} className="animate-pop">
          {step === 0 && (
            <Q icon={<Wallet className="size-5" />} title="What's your budget for this meal?" hint="Per serving. We'll count ingredient cost, not full pack price.">
              <div className="grid grid-cols-2 gap-3">
                {BUDGETS.map((b) => (
                  <Opt key={b.id} active={p.budget === b.id} onClick={() => set("budget", b.id)} title={b.label} sub={b.id === "30-50" ? "Month-end mode" : b.id === "50-75" ? "Everyday" : b.id === "75-100" ? "Protein-rich" : "Treat yourself"} />
                ))}
              </div>
            </Q>
          )}
          {step === 1 && (
            <Q icon={<Leaf className="size-5" />} title="What do you eat?">
              <div className="grid gap-3 sm:grid-cols-3">
                {DIETS.map((d) => {
                  const I = ICONS.diet[d.id];
                  return <Opt key={d.id} active={p.diet === d.id} onClick={() => set("diet", d.id)} title={d.label} sub={d.hint} icon={<I className="size-5" />} />;
                })}
              </div>
            </Q>
          )}
          {step === 2 && (
            <Q icon={<Zap className="size-5" />} title="What's your goal?">
              <div className="grid grid-cols-2 gap-3">
                {GOALS.map((g) => {
                  const I = ICONS.goal[g.id];
                  return <Opt key={g.id} active={p.goal === g.id} onClick={() => set("goal", g.id)} title={g.label} sub={g.hint} icon={<I className="size-5" />} />;
                })}
              </div>
            </Q>
          )}
          {step === 3 && (
            <Q icon={<CookingPot className="size-5" />} title="What can you cook with?" hint="Select everything you have access to in your hostel.">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {EQUIPMENT.map((e) => {
                  const I = ICONS.equipment[e.id];
                  return <Opt key={e.id} multi active={p.equipment.includes(e.id)} onClick={() => toggleEq(e.id)} title={e.label} icon={<I className="size-5" />} />;
                })}
              </div>
            </Q>
          )}
          {step === 4 && (
            <Q icon={<Timer className="size-5" />} title="How much time do you have?">
              <div className="grid grid-cols-3 gap-3">
                {TIMES.map((t) => <Opt key={t.id} active={p.time === t.id} onClick={() => set("time", t.id)} title={t.label} sub={t.hint} icon={<Clock className="size-5" />} />)}
              </div>
            </Q>
          )}
          {step === 5 && (
            <Q icon={<Sparkles className="size-5" />} title="How do you like to prepare food?">
              <div className="grid grid-cols-2 gap-3">
                {MODES.map((m) => <Opt key={m.id} active={p.mode === m.id} onClick={() => set("mode", m.id)} title={m.label} sub={m.hint} />)}
              </div>
            </Q>
          )}
        </div>

        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-line bg-white p-3 md:static md:mt-8 md:border-0 md:bg-transparent md:p-0">
          <div className="mx-auto flex max-w-2xl gap-3">
            {step > 0 && <Button variant="secondary" size="lg" onClick={() => setStep(step - 1)} aria-label="Previous question"><ArrowLeft className="size-4" /></Button>}
            {last ? (
              <Button size="lg" className="flex-1" onClick={submit}><Sparkles className="size-4" /> Show my meals</Button>
            ) : (
              <Button size="lg" className="flex-1" onClick={() => setStep(step + 1)}>Next <ArrowRight className="size-4" /></Button>
            )}
            {!last && <Button variant="ghost" size="lg" onClick={submit} className="hidden sm:inline-flex">Skip to results</Button>}
          </div>
        </div>
      </div>
    </div>
  );
}

function Q({ icon, title, hint, children }: { icon: React.ReactNode; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">{icon}</span>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>
          {hint && <p className="text-[13px] text-muted">{hint}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

function Opt({ active, onClick, title, sub, icon, multi }: { active: boolean; onClick: () => void; title: string; sub?: string; icon?: React.ReactNode; multi?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn("relative flex min-h-[76px] items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-card ring-1 transition", active ? "ring-2 ring-brand-500" : "ring-line hover:ring-ink/25")}
    >
      {icon && <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", active ? "bg-brand-500 text-white" : "bg-sand text-ink-2")}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-extrabold">{title}</span>
        {sub && <span className="block text-[12.5px] text-muted">{sub}</span>}
      </span>
      <span className={cn("grid size-5 shrink-0 place-items-center ring-2", multi ? "rounded-md" : "rounded-full", active ? "bg-brand-500 ring-brand-500" : "ring-line")}>
        {active && <Check className="size-3 text-white" strokeWidth={4} />}
      </span>
    </button>
  );
}
