"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChefHat, ChevronDown, ClipboardList, Compass, Home, LayoutDashboard, MapPin, ShoppingBag, ShoppingBasket, User } from "lucide-react";
import { CAMPUS, HOSTELS } from "@/data/catalog";
import { computeBill, cn, inr } from "@/lib/utils";
import { useCartCount, useDishMap, useGroceryCount, useStore } from "@/lib/store";
import { Sheet } from "./ui";
import { Logo } from "./logo";

const NAV = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/cooksmart", label: "CookSmart", icon: ChefHat },
  { href: "/orders", label: "Orders", icon: ClipboardList },
  { href: "/profile", label: "Profile", icon: User },
];

function isActive(path: string, href: string) {
  if (href === "/home") return path === "/home" || path.startsWith("/meal");
  if (href === "/cooksmart") return path.startsWith("/cooksmart") || path.startsWith("/recipes") || path.startsWith("/groceries");
  return path.startsWith(href);
}

export function HostelPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const session = useStore((s) => s.session);
  const setSession = useStore((s) => s.setSession);
  return (
    <Sheet open={open} onClose={onClose} title="Your hostel">
      <div className="p-4">
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-700">
          <MapPin className="size-4" /> {CAMPUS.name} · we&apos;ll suggest the nearest pickup point
        </div>
        <div className="grid grid-cols-2 gap-2">
          {HOSTELS.map((h) => (
            <button
              key={h}
              onClick={() => { setSession({ hostel: h }); onClose(); }}
              className={cn("rounded-xl px-3 py-3 text-left text-sm font-semibold ring-1 transition", session.hostel === h ? "bg-ink text-white ring-ink" : "bg-white text-ink-2 ring-line hover:ring-ink/30")}
            >
              {h}
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

export function StudentShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const session = useStore((s) => s.session);
  const cartCount = useCartCount();
  const groceryCount = useGroceryCount();
  const cart = useStore((s) => s.cart);
  const dishMap = useDishMap();
  const [hostelOpen, setHostelOpen] = useState(false);
  const bill = computeBill(cart, dishMap);
  // hide on pages that have their own sticky action bar
  const showCartBar = cartCount > 0 && !path.startsWith("/cart") && !path.startsWith("/orders/") && !/^\/meal\/[^/]+$/.test(path) && !path.startsWith("/recipes/") && !path.startsWith("/groceries");

  return (
    <div className="min-h-dvh pb-24 md:pb-10">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <Link href="/home" className="shrink-0" aria-label="Campus Food Companion home">
            <Logo compact />
          </Link>
          <button onClick={() => setHostelOpen(true)} className="group flex min-w-0 flex-col items-start text-left">
            <span className="flex items-center gap-1 text-[15px] font-extrabold leading-tight text-ink">
              <MapPin className="size-4 text-brand-500" strokeWidth={2.5} />
              <span className="truncate">{session.hostel}</span>
              <ChevronDown className="size-4 text-brand-500 transition group-hover:translate-y-0.5" strokeWidth={2.5} />
            </span>
            <span className="truncate pl-5 text-xs text-muted">{CAMPUS.name}, {CAMPUS.city}</span>
          </button>

          <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className={cn("flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition", isActive(path, href) ? "bg-brand-50 text-brand-600" : "text-ink-2 hover:bg-sand")}>
                <Icon className="size-4" /> {label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 md:ml-2">
            <Link href="/partner" className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-muted ring-1 ring-line hover:bg-sand lg:flex" title="Partner & admin dashboards">
              <LayoutDashboard className="size-4" /> Dashboards
            </Link>
            {groceryCount > 0 && (
              <Link href="/groceries" aria-label={`Grocery basket, ${groceryCount} packs`} className="relative grid size-10 place-items-center rounded-xl text-ink-2 hover:bg-sand">
                <ShoppingBasket className="size-5" />
                <span className="absolute right-0.5 top-0.5 grid min-w-[18px] place-items-center rounded-full bg-veg px-1 text-[10px] font-bold text-white">{groceryCount}</span>
              </Link>
            )}
            <Link href="/cart" aria-label={`Meal cart, ${cartCount} items`} className="relative grid size-10 place-items-center rounded-xl text-ink-2 hover:bg-sand">
              <ShoppingBag className="size-5" />
              {cartCount > 0 && <span className="absolute right-0.5 top-0.5 grid min-w-[18px] place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">{cartCount}</span>}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl">{children}</main>

      {showCartBar && (
        <div className="fixed inset-x-0 bottom-[72px] z-40 px-3 md:bottom-6">
          <Link href="/cart" className="animate-pop mx-auto flex max-w-lg items-center justify-between rounded-2xl bg-veg px-4 py-3 text-white shadow-lift transition hover:brightness-105">
            <div>
              <p className="text-[13px] font-bold">{cartCount} item{cartCount > 1 ? "s" : ""} · {inr(bill.itemTotal)}</p>
              <p className="text-[11px] text-white/80">Free campus pickup · no delivery fee</p>
            </div>
            <span className="flex items-center gap-1 text-sm font-extrabold">View cart <ShoppingBag className="size-4" /></span>
          </Link>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden" aria-label="Primary">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(path, href);
            return (
              <Link key={href} href={href} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold", active ? "text-brand-600" : "text-muted")}>
                <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", active && "bg-brand-50")}>
                  <Icon className="size-[20px]" strokeWidth={active ? 2.5 : 2} />
                </span>
                {label}
              </Link>
            );
          })}
        </div>
      </nav>

      <HostelPicker open={hostelOpen} onClose={() => setHostelOpen(false)} />
    </div>
  );
}
