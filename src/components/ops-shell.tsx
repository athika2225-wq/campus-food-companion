"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, BarChart3, ClipboardList, PackageCheck, Store, UtensilsCrossed } from "lucide-react";
import { PARTNERS } from "@/data/catalog";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { DemoBadge } from "./ui";

const PARTNER_NAV = [
  { href: "/partner", label: "Orders", icon: ClipboardList },
  { href: "/partner/menu", label: "Menu & prices", icon: UtensilsCrossed },
  { href: "/partner/batches", label: "Pickup batches", icon: PackageCheck },
];
const ADMIN_NAV = [{ href: "/admin", label: "Pilot analytics", icon: BarChart3 }];

export function OpsShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const activePartnerId = useStore((s) => s.activePartnerId);
  const setActivePartner = useStore((s) => s.setActivePartner);
  const isAdmin = path.startsWith("/admin");
  const pending = useStore((s) => s.orders.filter((o) => o.status === "placed" && o.items.some((i) => i.partnerId === s.activePartnerId)).length);
  const all = [...PARTNER_NAV, ...ADMIN_NAV];

  const NavLink = ({ href, label, icon: Icon }: (typeof all)[number]) => {
    const active = href === "/partner" ? path === "/partner" : path.startsWith(href);
    return (
      <Link href={href} className={cn("flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition", active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white")}>
        <Icon className="size-[18px]" /> <span className="flex-1">{label}</span>
        {href === "/partner" && pending > 0 && <span className="rounded-full bg-brand-500 px-1.5 text-[11px] font-bold text-white">{pending}</span>}
      </Link>
    );
  };

  return (
    <div className="min-h-dvh bg-cream lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col bg-ink p-4 lg:flex">
        <Link href="/" className="px-1"><Logo light /></Link>
        <div className="mt-6">
          <label htmlFor="partner-select" className="px-1 text-[11px] font-bold uppercase tracking-wider text-white/40">Signed in as partner</label>
          <select id="partner-select" value={activePartnerId} onChange={(e) => setActivePartner(e.target.value)} className="mt-1.5 w-full rounded-xl bg-white/10 px-3 py-2.5 text-[13.5px] font-semibold text-white outline-none ring-1 ring-white/10 [&>option]:text-ink">
            {PARTNERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <nav className="mt-5 space-y-1" aria-label="Partner">
          <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-white/40">Food partner</p>
          {PARTNER_NAV.map((n) => <NavLink key={n.href} {...n} />)}
          <p className="px-3 pb-1 pt-4 text-[11px] font-bold uppercase tracking-wider text-white/40">Swiggy pilot ops</p>
          {ADMIN_NAV.map((n) => <NavLink key={n.href} {...n} />)}
        </nav>
        <div className="mt-auto space-y-3">
          <DemoBadge text="All data simulated" />
          <Link href="/home" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold text-white/70 ring-1 ring-white/10 hover:bg-white/5"><ArrowLeft className="size-4" /> Student app</Link>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 bg-ink lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/"><Logo light compact /></Link>
          {!isAdmin && (
            <select aria-label="Partner" value={activePartnerId} onChange={(e) => setActivePartner(e.target.value)} className="max-w-[55%] rounded-lg bg-white/10 px-2 py-1.5 text-[12.5px] font-semibold text-white outline-none [&>option]:text-ink">
              {PARTNERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
          <Link href="/home" className="flex items-center gap-1 text-[12.5px] font-semibold text-white/70"><Store className="size-4" /> App</Link>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Dashboard">
          {all.map(({ href, label, icon: Icon }) => {
            const active = href === "/partner" ? path === "/partner" : path.startsWith(href);
            return (
              <Link key={href} href={href} className={cn("flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold", active ? "bg-white text-ink" : "text-white/70")}>
                <Icon className="size-4" /> {label}
              </Link>
            );
          })}
        </nav>
      </div>

      <main className="min-w-0 p-4 md:p-6 lg:p-8">{children}</main>
    </div>
  );
}
