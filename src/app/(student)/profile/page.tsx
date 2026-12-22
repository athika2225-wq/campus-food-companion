"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BarChart3, ChefHat, ChevronRight, Info, LogOut, MapPin, PiggyBank, RotateCcw, Store, Truck, Wallet } from "lucide-react";
import { CAMPUS } from "@/data/catalog";
import { useStore } from "@/lib/store";
import { inr } from "@/lib/utils";
import { HostelPicker } from "@/components/student-shell";
import { useToast } from "@/components/providers";
import { Button, Card, DemoBadge, Sheet } from "@/components/ui";

export default function ProfilePage() {
  const router = useRouter();
  const toast = useToast();
  const session = useStore((s) => s.session);
  const setSession = useStore((s) => s.setSession);
  const all = useStore((s) => s.orders);
  const resetDemo = useStore((s) => s.resetDemo);
  const [hostelOpen, setHostelOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const stats = useMemo(() => {
    const mine = all.filter((o) => o.source === "student" && o.status !== "rejected");
    const spent = mine.reduce((s, o) => s + o.bill.total, 0);
    const saved = mine.reduce((s, o) => s + o.bill.deliverySaved + o.bill.discount, 0);
    return { count: mine.length, spent, saved };
  }, [all]);

  return (
    <div className="px-4 pb-10 pt-5">
      <Card className="flex items-center gap-4 p-5">
        <span className="grid size-16 place-items-center rounded-2xl bg-brand-500 text-2xl font-extrabold text-white">{(session.name || "G").charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-extrabold">{session.name || "Guest student"}</p>
          <p className="text-[13px] text-muted">{session.guest ? "Browsing as guest" : "Signed in (demo)"} · {CAMPUS.name}</p>
          <button onClick={() => setHostelOpen(true)} className="mt-1 flex items-center gap-1 text-[13px] font-bold text-brand-600"><MapPin className="size-3.5" /> {session.hostel} · change</button>
        </div>
      </Card>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <Mini icon={<Wallet className="size-4" />} label="Orders" value={String(stats.count)} />
        <Mini icon={<PiggyBank className="size-4" />} label="Saved on delivery" value={inr(stats.saved)} />
        <Mini icon={<BarChart3 className="size-4" />} label="Spent" value={inr(stats.spent)} />
      </div>

      <Card className="mt-5 divide-y divide-line">
        <Item href="/orders" icon={<Truck className="size-5" />} title="Orders & pickup codes" />
        <Item href="/groceries" icon={<ChefHat className="size-5" />} title="Grocery basket (CookSmart)" />
        <Item href="/cooksmart" icon={<ChefHat className="size-5" />} title="Update food preferences" />
      </Card>

      <h2 className="mb-2 mt-7 text-[13px] font-bold uppercase tracking-wider text-faint">Demo console</h2>
      <Card className="divide-y divide-line">
        <Item href="/partner" icon={<Store className="size-5" />} title="Food partner dashboard" sub="Accept orders, edit menu, manage batches" />
        <Item href="/partner/batches" icon={<Truck className="size-5" />} title="Grouped campus pickup" sub="Batches per hostel & pickup window" />
        <Item href="/admin" icon={<BarChart3 className="size-5" />} title="Swiggy pilot ops dashboard" sub="Adoption, revenue & partner performance" />
      </Card>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => setResetOpen(true)}><RotateCcw className="size-4" /> Reset demo data</Button>
        <Button variant="ghost" onClick={() => { setSession({ onboarded: false, name: "", guest: true }); router.push("/"); }}><LogOut className="size-4" /> Sign out</Button>
      </div>

      <div className="mt-8 rounded-2xl bg-white p-4 text-[12.5px] leading-relaxed text-muted ring-1 ring-line">
        <p className="mb-1 flex items-center gap-1.5 font-bold text-ink-2"><Info className="size-4" /> About this prototype <DemoBadge /></p>
        Campus Food Companion is a competition prototype. It is not connected to Swiggy or Instamart — all partners, prices, orders, grocery products and analytics are simulated and stored only in this browser. Food photos are from Wikimedia Commons (see README for credits).
      </div>

      <HostelPicker open={hostelOpen} onClose={() => setHostelOpen(false)} />
      <Sheet open={resetOpen} onClose={() => setResetOpen(false)} title="Reset demo data?" footer={
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setResetOpen(false)}>Cancel</Button>
          <Button className="flex-1" onClick={() => { resetDemo(); setResetOpen(false); toast("Demo data reset"); router.push("/"); }}>Reset</Button>
        </div>
      }>
        <p className="p-5 text-[14px] text-ink-2">This clears your cart, orders, grocery basket and partner menu edits, and restores the original demo orders. Useful before a presentation.</p>
      </Sheet>
    </div>
  );
}

function Mini({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="p-3">
      <span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-600">{icon}</span>
      <p className="mt-2 text-lg font-extrabold">{value}</p>
      <p className="text-[11px] font-semibold text-muted">{label}</p>
    </Card>
  );
}

function Item({ href, icon, title, sub }: { href: string; icon: React.ReactNode; title: string; sub?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 p-4 hover:bg-cream">
      <span className="text-ink-2">{icon}</span>
      <span className="flex-1">
        <span className="block text-[14.5px] font-semibold">{title}</span>
        {sub && <span className="block text-[12px] text-muted">{sub}</span>}
      </span>
      <ChevronRight className="size-4 text-faint" />
    </Link>
  );
}
