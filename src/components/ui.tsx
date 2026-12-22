"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState, type ComponentProps, type ReactNode } from "react";
import { FlaskConical, Minus, Plus, ShieldCheck, Star, UtensilsCrossed, X } from "lucide-react";
import type { Diet } from "@/lib/types";
import { cn } from "@/lib/utils";

// ---------- Image with graceful fallback ----------
export function Img({ src, alt, className, label }: { src: string; alt: string; className?: string; label?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) {
    return (
      <div className={cn("grid place-items-center bg-gradient-to-br from-brand-50 to-sand text-brand-600", className)} role="img" aria-label={alt}>
        <div className="flex flex-col items-center gap-1 px-2 text-center">
          <UtensilsCrossed className="size-6 opacity-70" />
          {label && <span className="text-[11px] font-semibold leading-tight text-ink-2">{label}</span>}
        </div>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={cn("object-cover", className)} />;
}

// ---------- Veg / non-veg marks (Indian FSSAI style) ----------
export function DietMark({ diet, className }: { diet: Diet; className?: string }) {
  const color = diet === "veg" ? "border-veg" : diet === "egg" ? "border-egg" : "border-nonveg";
  const fill = diet === "veg" ? "bg-veg" : diet === "egg" ? "bg-egg" : "bg-nonveg";
  return (
    <span
      title={diet === "veg" ? "Vegetarian" : diet === "egg" ? "Contains egg" : "Non-vegetarian"}
      className={cn("inline-grid size-3.5 shrink-0 place-items-center rounded-[3px] border-[1.5px] bg-white", color, className)}
    >
      {diet === "nonveg" ? (
        <span className="size-0 border-x-[3.5px] border-b-[6px] border-x-transparent border-b-nonveg" />
      ) : (
        <span className={cn("size-1.5 rounded-full", fill)} />
      )}
    </span>
  );
}

// ---------- Buttons ----------
type BtnProps = ComponentProps<"button"> & { variant?: "primary" | "secondary" | "ghost" | "dark" | "danger"; size?: "sm" | "md" | "lg" };
const btnBase = "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500";
const btnVariants = {
  primary: "bg-brand-500 text-white hover:bg-brand-600 shadow-[0_6px_16px_-6px_rgb(252_128_25/0.7)]",
  secondary: "bg-white text-brand-600 ring-1 ring-brand-200 hover:bg-brand-50",
  ghost: "text-ink-2 hover:bg-sand",
  dark: "bg-ink text-white hover:bg-ink-2",
  danger: "bg-white text-nonveg ring-1 ring-red-200 hover:bg-red-50",
};
const btnSizes = { sm: "h-8 px-3 text-xs", md: "h-10 px-4 text-sm", lg: "h-12 px-5 text-[15px]" };

export function Button({ variant = "primary", size = "md", className, ...p }: BtnProps) {
  return <button className={cn(btnBase, btnVariants[variant], btnSizes[size], className)} {...p} />;
}

export function LinkButton({ variant = "primary", size = "md", className, ...p }: ComponentProps<typeof Link> & { variant?: BtnProps["variant"]; size?: BtnProps["size"] }) {
  return <Link className={cn(btnBase, btnVariants[variant], btnSizes[size], className)} {...p} />;
}

// ---------- Quantity stepper (Swiggy "ADD" button) ----------
export function QtyStepper({ qty, onChange, max = 10, size = "md", disabled }: { qty: number; onChange: (q: number) => void; max?: number; size?: "sm" | "md"; disabled?: boolean }) {
  const h = size === "sm" ? "h-8 min-w-[84px] text-sm" : "h-10 min-w-[100px] text-[15px]";
  if (qty === 0) {
    return (
      <button
        disabled={disabled}
        onClick={() => onChange(1)}
        className={cn(h, "rounded-xl bg-white px-4 font-extrabold tracking-wide text-veg shadow-card ring-1 ring-line transition hover:bg-emerald-50 active:scale-95 disabled:text-faint disabled:shadow-none")}
      >
        {disabled ? "SOLD OUT" : "ADD"}
      </button>
    );
  }
  return (
    <div className={cn(h, "flex items-center justify-between rounded-xl bg-white font-extrabold text-veg shadow-card ring-1 ring-line")}>
      <button aria-label="Decrease quantity" onClick={() => onChange(qty - 1)} className="grid h-full w-8 place-items-center rounded-l-xl hover:bg-emerald-50">
        <Minus className="size-4" strokeWidth={3} />
      </button>
      <span className="tabular-nums">{qty}</span>
      <button aria-label="Increase quantity" disabled={qty >= max} onClick={() => onChange(qty + 1)} className="grid h-full w-8 place-items-center rounded-r-xl hover:bg-emerald-50 disabled:opacity-30">
        <Plus className="size-4" strokeWidth={3} />
      </button>
    </div>
  );
}

// ---------- Chips & badges ----------
export function Chip({ active, children, className, ...p }: ComponentProps<"button"> & { active?: boolean }) {
  return (
    <button
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition",
        active ? "bg-ink text-white" : "bg-white text-ink-2 ring-1 ring-line hover:ring-ink/30",
        className,
      )}
      aria-pressed={active}
      {...p}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "brand" | "green" | "red" | "blue" | "amber" | "dark"; className?: string }) {
  const tones = {
    neutral: "bg-sand text-ink-2",
    brand: "bg-brand-50 text-brand-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
    blue: "bg-sky-50 text-sky-700",
    amber: "bg-amber-50 text-amber-700",
    dark: "bg-ink text-white",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide", tones[tone], className)}>{children}</span>;
}

export function Rating({ value, count, className }: { value: number; count?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2", className)}>
      <span className="grid size-[18px] place-items-center rounded-full bg-veg">
        <Star className="size-2.5 fill-white text-white" />
      </span>
      {value.toFixed(1)}
      {count !== undefined && <span className="font-medium text-faint">({count >= 1000 ? (count / 1000).toFixed(1) + "k" : count})</span>}
    </span>
  );
}

export function VerifiedTag({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-[12px] font-semibold text-veg", className)}>
      <ShieldCheck className="size-3.5" /> Verified partner
    </span>
  );
}

export function DemoBadge({ className, text = "Demo data" }: { className?: string; text?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-700 ring-1 ring-amber-200", className)}>
      <FlaskConical className="size-3" /> {text}
    </span>
  );
}

// ---------- Layout bits ----------
export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight text-ink md:text-xl">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ className, children, ...p }: ComponentProps<"div">) {
  return (
    <div className={cn("rounded-[var(--radius-card)] bg-white shadow-card ring-1 ring-line/70", className)} {...p}>
      {children}
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-2xl bg-brand-50 text-brand-500">{icon}</div>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-xs text-sm text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-xl", className)} />;
}

// ---------- Bottom sheet / modal ----------
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; footer?: ReactNode }) {
  // Close when the route is hidden by Next's Activity-based navigation
  useLayoutEffect(() => () => onClose(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close" className="animate-fade absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="animate-sheet relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift md:rounded-3xl">
        {title && (
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h3 className="text-base font-extrabold">{title}</h3>
            <button onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-full bg-sand text-ink-2 hover:bg-line">
              <X className="size-4" />
            </button>
          </div>
        )}
        <div className="overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-line bg-white p-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition", checked ? "bg-veg" : "bg-line")}
    >
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}

export function Stat({ label, value, sub, icon, tone = "brand" }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: "brand" | "green" | "blue" | "ink" }) {
  const tones = { brand: "bg-brand-50 text-brand-600", green: "bg-emerald-50 text-emerald-700", blue: "bg-sky-50 text-sky-700", ink: "bg-sand text-ink-2" };
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12.5px] font-semibold text-muted">{label}</p>
        {icon && <span className={cn("grid size-8 place-items-center rounded-lg", tones[tone])}>{icon}</span>}
      </div>
      <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-[12px] text-muted">{sub}</p>}
    </Card>
  );
}
