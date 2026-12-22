"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BellRing, Check, ChefHat, Clock, IndianRupee, KeyRound, MapPin, PackageCheck, ShieldCheck, Star, Timer, X } from "lucide-react";
import { PARTNERS, PICKUP_POINTS } from "@/data/catalog";
import { useStore } from "@/lib/store";
import type { Order, OrderStatus } from "@/lib/types";
import { cn, inr, timeAgo } from "@/lib/utils";
import { STATUS_LABEL } from "@/components/dish";
import { useToast } from "@/components/providers";
import { Badge, Button, Card, DemoBadge, DietMark, EmptyState, Sheet, Stat } from "@/components/ui";

const TABS: { id: OrderStatus; label: string }[] = [
  { id: "placed", label: "New" },
  { id: "confirmed", label: "Accepted" },
  { id: "preparing", label: "Preparing" },
  { id: "ready", label: "Ready" },
  { id: "collected", label: "Completed" },
  { id: "rejected", label: "Rejected" },
];

const REJECT_REASONS = ["Item sold out", "Kitchen at capacity", "Pickup slot too soon", "Other"];

export default function PartnerOrders() {
  const toast = useToast();
  const partnerId = useStore((s) => s.activePartnerId);
  const allOrders = useStore((s) => s.orders);
  const dishes = useStore((s) => s.dishes);
  const setStatus = useStore((s) => s.setStatus);
  const verifyPickup = useStore((s) => s.verifyPickup);
  const partner = PARTNERS.find((p) => p.id === partnerId)!;
  const [tab, setTab] = useState<OrderStatus>("placed");
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [verifying, setVerifying] = useState<Order | null>(null);
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState("");

  const orders = useMemo(() => allOrders.filter((o) => o.items.some((i) => i.partnerId === partnerId)), [allOrders, partnerId]);
  const mine = (o: Order) => o.items.filter((i) => i.partnerId === partnerId);
  const value = (o: Order) => mine(o).reduce((s, i) => s + i.price * i.qty, 0);

  const kpi = useMemo(() => {
    const live = orders.filter((o) => o.status !== "rejected");
    const revenue = live.reduce((s, o) => s + value(o), 0);
    const counts: Record<string, number> = {};
    live.forEach((o) => mine(o).forEach((i) => (counts[i.name] = (counts[i.name] ?? 0) + i.qty)));
    const popular = Object.entries(counts).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 5);
    const bySlot: Record<string, number> = {};
    live.forEach((o) => (bySlot[o.slot.label] = (bySlot[o.slot.label] ?? 0) + 1));
    const slots = Object.entries(bySlot).map(([slot, n]) => ({ slot: slot.replace(" PM", ""), n })).sort((a, b) => a.slot.localeCompare(b.slot));
    const myDishes = dishes.filter((d) => d.partnerId === partnerId);
    const avgPrep = Math.round(myDishes.reduce((s, d) => s + d.prepMins, 0) / Math.max(myDishes.length, 1));
    return { count: live.length, revenue, pending: orders.filter((o) => o.status === "placed").length, popular, slots, avgPrep };
  }, [orders, dishes, partnerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = orders.filter((o) => o.status === tab).sort((a, b) => (tab === "placed" ? a.createdAt - b.createdAt : b.createdAt - a.createdAt));
  const counts = Object.fromEntries(TABS.map((t) => [t.id, orders.filter((o) => o.status === t.id).length]));

  const act = (o: Order, s: OrderStatus, msg: string) => { setStatus(o.id, s); toast(msg); };
  const submitCode = () => {
    if (!verifying) return;
    if (verifyPickup(verifying.id, code)) {
      toast(`Code verified · ${verifying.id} collected`);
      setVerifying(null);
      setCode("");
    } else setCodeErr("Code doesn't match this order");
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-brand-600"><ShieldCheck className="size-4" /> Verified food partner</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">{partner.name}</h1>
          <p className="text-[13.5px] text-muted">{partner.cook} · {partner.area} · <Star className="inline size-3.5 fill-amber-400 text-amber-400" /> {partner.rating}</p>
        </div>
        <DemoBadge text="Simulated orders" />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Orders today" value={kpi.count} icon={<ClipboardIcon />} />
        <Stat label="Revenue today" value={inr(kpi.revenue)} icon={<IndianRupee className="size-4" />} tone="green" />
        <Stat label="Awaiting acceptance" value={kpi.pending} icon={<BellRing className="size-4" />} tone={kpi.pending ? "brand" : "ink"} sub={kpi.pending ? "Accept within 5 min" : "All caught up"} />
        <Stat label="Avg. prep time" value={`${kpi.avgPrep} min`} icon={<Timer className="size-4" />} tone="blue" sub="Across your menu" />
      </div>

      <div className="mt-6 grid gap-6 [&>*]:min-w-0 xl:grid-cols-[1fr_340px]">
        <div>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-card ring-1 ring-line">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={tab === t.id} className={cn("flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13.5px] font-bold transition", tab === t.id ? "bg-ink text-white" : "text-muted hover:bg-sand")}>
                {t.label}
                <span className={cn("rounded-full px-1.5 text-[11px]", tab === t.id ? "bg-white/20" : t.id === "placed" && counts[t.id] ? "bg-brand-500 text-white" : "bg-sand")}>{counts[t.id]}</span>
              </button>
            ))}
          </div>

          {list.length === 0 ? (
            <Card className="mt-4"><EmptyState icon={<ChefHat className="size-7" />} title={`No ${TABS.find((t) => t.id === tab)!.label.toLowerCase()} orders`} text={tab === "placed" ? "New orders from students appear here instantly. Place one from the student app to try it." : "Orders move here as you update them."} /></Card>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {list.map((o) => {
                const point = PICKUP_POINTS.find((p) => p.id === o.pickupPointId);
                return (
                  <Card key={o.id} className={cn("flex flex-col p-4", o.source === "student" && "ring-2 ring-brand-300")}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="flex items-center gap-2 text-[15px] font-extrabold">{o.id} {o.source === "student" && <Badge tone="brand">From your demo</Badge>}</p>
                        <p className="text-[12.5px] text-muted">{o.studentName} · {o.hostel}</p>
                      </div>
                      <p className="text-right text-[12px] text-faint"><Clock className="mr-0.5 inline size-3" />{timeAgo(o.createdAt)}</p>
                    </div>
                    <ul className="mt-3 space-y-1 rounded-xl bg-cream p-3 text-[14px]">
                      {mine(o).map((i) => (
                        <li key={i.dishId} className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 font-semibold"><DietMark diet={i.diet} /> {i.qty} × {i.name}</span>
                          <span className="tabular-nums text-muted">{inr(i.price * i.qty)}</span>
                        </li>
                      ))}
                    </ul>
                    {o.note && <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[12.5px] font-semibold text-amber-800">Note: {o.note}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-2">
                      <span className="flex items-center gap-1"><MapPin className="size-3.5 text-brand-500" /> {point?.name}</span>
                      <span className="flex items-center gap-1"><Clock className="size-3.5 text-brand-500" /> {o.slot.day} {o.slot.label}</span>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                      <p className="text-[15px] font-extrabold">{inr(value(o))}</p>
                      <div className="flex gap-2">
                        {o.status === "placed" && (<>
                          <Button size="sm" variant="danger" onClick={() => setRejecting(o)}><X className="size-4" /> Reject</Button>
                          <Button size="sm" onClick={() => act(o, "confirmed", `${o.id} accepted`)}><Check className="size-4" /> Accept</Button>
                        </>)}
                        {o.status === "confirmed" && <Button size="sm" onClick={() => act(o, "preparing", `${o.id} is being prepared`)}><ChefHat className="size-4" /> Start preparing</Button>}
                        {o.status === "preparing" && <Button size="sm" onClick={() => act(o, "ready", `${o.id} marked ready at ${point?.name}`)}><PackageCheck className="size-4" /> Mark ready</Button>}
                        {o.status === "ready" && <Button size="sm" variant="dark" onClick={() => { setVerifying(o); setCode(""); setCodeErr(""); }}><KeyRound className="size-4" /> Verify pickup</Button>}
                        {(o.status === "collected" || o.status === "rejected") && <Badge tone={o.status === "collected" ? "green" : "red"}>{STATUS_LABEL[o.status]}</Badge>}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <h2 className="font-extrabold">Popular dishes today</h2>
            <p className="text-[12px] text-muted">Portions sold</p>
            <div className="mt-2 h-48" role="img" aria-label={`Popular dishes: ${kpi.popular.map((p) => `${p.name} ${p.qty}`).join(", ")}`}>
              <ResponsiveContainer>
                <BarChart data={kpi.popular} layout="vertical" margin={{ left: 0, right: 16 }}>
                  <CartesianGrid horizontal={false} stroke="#ebe7e1" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#686b78" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11.5, fill: "#3d4152" }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "#fff5ed" }} contentStyle={{ borderRadius: 12, border: "1px solid #ebe7e1", fontSize: 12 }} formatter={(v) => [`${v} portions`, "Sold"]} />
                  <Bar dataKey="qty" fill="#fc8019" radius={[0, 4, 4, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="p-4">
            <h2 className="font-extrabold">Orders by pickup window</h2>
            <p className="text-[12px] text-muted">Plan batch cooking around these peaks</p>
            <div className="mt-2 h-40" role="img" aria-label={`Orders by window: ${kpi.slots.map((s) => `${s.slot} ${s.n}`).join(", ")}`}>
              <ResponsiveContainer>
                <BarChart data={kpi.slots} margin={{ left: -24, right: 4 }}>
                  <CartesianGrid vertical={false} stroke="#ebe7e1" />
                  <XAxis dataKey="slot" tick={{ fontSize: 10.5, fill: "#686b78" }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#686b78" }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "#fff5ed" }} contentStyle={{ borderRadius: 12, border: "1px solid #ebe7e1", fontSize: 12 }} formatter={(v) => [`${v} orders`, "Orders"]} />
                  <Bar dataKey="n" fill="#1b1e28" radius={[4, 4, 0, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>

      <Sheet open={!!rejecting} onClose={() => setRejecting(null)} title={`Reject ${rejecting?.id ?? ""}?`}>
        <div className="space-y-2 p-4">
          <p className="pb-1 text-[13px] text-muted">The student is notified and (in a live system) refunded automatically.</p>
          {REJECT_REASONS.map((r) => (
            <button key={r} onClick={() => { if (rejecting) act(rejecting, "rejected", `${rejecting.id} rejected · ${r}`); setRejecting(null); }} className="w-full rounded-xl p-3.5 text-left text-[14px] font-semibold ring-1 ring-line hover:bg-red-50 hover:ring-red-200">
              {r}
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet open={!!verifying} onClose={() => setVerifying(null)} title={`Verify pickup · ${verifying?.id ?? ""}`} footer={<Button size="lg" className="w-full" disabled={code.length !== 4} onClick={submitCode}>Verify & hand over</Button>}>
        <div className="p-5">
          <p className="text-[14px] text-ink-2">Ask <b>{verifying?.studentName}</b> for their 4-digit pickup code.</p>
          <input autoFocus inputMode="numeric" aria-label="Pickup code" value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 4)); setCodeErr(""); }} placeholder="••••" className="mt-4 h-16 w-full rounded-2xl bg-cream text-center text-3xl font-extrabold tracking-[0.5em] outline-none ring-1 ring-line focus:ring-2 focus:ring-brand-400" />
          {codeErr && <p className="mt-2 text-[13px] font-semibold text-nonveg">{codeErr}</p>}
          {verifying?.source === "seed" && <p className="mt-3 text-[12px] text-faint">Demo hint: this simulated order&apos;s code is {verifying.code}.</p>}
        </div>
      </Sheet>
    </div>
  );
}

function ClipboardIcon() {
  return <PackageCheck className="size-4" />;
}
