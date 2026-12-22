"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, CheckCircle2, ChefHat, IndianRupee, Info, MapPin, Repeat, ShieldCheck, ShoppingBag, Star, Store, Table2, Users } from "lucide-react";
import { PARTNERS } from "@/data/catalog";
import { useStore } from "@/lib/store";
import { cn, inr } from "@/lib/utils";
import { Card, Chip, DemoBadge, Stat } from "@/components/ui";

// ILLUSTRATIVE PILOT DATA — deterministic, not real Swiggy metrics.
const PILOT = {
  students: 1248, orders: 3412, completed: 3187, aov: 78, repeat: 46, pickupSuccess: 97.2, partnersActive: 4, partnersOnboarding: 12,
};
const REVENUE_28 = Array.from({ length: 28 }, (_, i) => {
  const d = new Date(2026, 10, 24 + i);
  const weekend = d.getDay() === 0 || d.getDay() === 6;
  const growth = 1 + i * 0.035;
  const wobble = [0.92, 1.05, 0.98, 1.1, 0.95, 1.02, 1.08][i % 7];
  const orders = Math.round(78 * growth * wobble * (weekend ? 1.25 : 1));
  return { day: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), orders, revenue: orders * 78 };
});
const BY_WINDOW = [
  { w: "12:30", n: 410 }, { w: "1:00", n: 520 }, { w: "1:30", n: 260 }, { w: "5:00", n: 180 },
  { w: "7:30", n: 560 }, { w: "8:00", n: 720 }, { w: "8:30", n: 510 }, { w: "9:00", n: 250 },
];
const FUNNEL = [
  { step: "Set preferences", n: 2140 },
  { step: "Viewed a recipe", n: 1610 },
  { step: "Opened grocery list", n: 930 },
  { step: "Added to basket", n: 620 },
  { step: "Basket checkout", n: 288 },
];
const PARTNER_PERF: Record<string, { orders30: number; accept: number; prep: number; onTime: number }> = {
  annapurna: { orders30: 1320, accept: 98, prep: 12, onTime: 97 },
  "maa-tiffin": { orders30: 980, accept: 95, prep: 14, onTime: 94 },
  fitbowl: { orders30: 640, accept: 99, prep: 6, onTime: 99 },
  "punjab-rasoi": { orders30: 472, accept: 91, prep: 11, onTime: 92 },
};

const axis = { fontSize: 11, fill: "#686b78" };
const tip = { borderRadius: 12, border: "1px solid #ebe7e1", fontSize: 12 };

export default function AdminPage() {
  const orders = useStore((s) => s.orders);
  const [range, setRange] = useState<7 | 14 | 28>(14);
  const [tableView, setTableView] = useState(false);
  const series = REVENUE_28.slice(-range);
  const rangeRevenue = series.reduce((s, d) => s + d.revenue, 0);

  const live = useMemo(() => {
    const valid = orders.filter((o) => o.status !== "rejected");
    const counts: Record<string, number> = {};
    valid.forEach((o) => o.items.forEach((i) => (counts[i.name] = (counts[i.name] ?? 0) + i.qty)));
    const byPartner: Record<string, { orders: number; revenue: number; rejected: number }> = {};
    orders.forEach((o) => {
      const pids = new Set(o.items.map((i) => i.partnerId));
      pids.forEach((pid) => {
        const cur = (byPartner[pid] ??= { orders: 0, revenue: 0, rejected: 0 });
        cur.orders++;
        if (o.status === "rejected") cur.rejected++;
        else cur.revenue += o.items.filter((i) => i.partnerId === pid).reduce((s, i) => s + i.price * i.qty, 0);
      });
    });
    return {
      orders: valid.length,
      revenue: valid.reduce((s, o) => s + o.bill.itemTotal, 0),
      collected: valid.filter((o) => o.status === "collected").length,
      student: orders.filter((o) => o.source === "student").length,
      popular: Object.entries(counts).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 7),
      byPartner,
    };
  }, [orders]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-brand-600"><Activity className="size-4" /> Swiggy campus pilot · IIT Kharagpur</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">Pilot operations</h1>
        </div>
        <DemoBadge text="Illustrative data" />
      </div>
      <p className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-[12.5px] font-semibold text-amber-800 ring-1 ring-amber-200">
        <Info className="mt-0.5 size-4 shrink-0" /> KPIs and trends below are illustrative figures for a hypothetical 4-week pilot — not real Swiggy data. Panels marked “live” are computed from the simulated orders in this browser session.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Student users" value={PILOT.students.toLocaleString("en-IN")} icon={<Users className="size-4" />} sub="7.8% of campus" />
        <Stat label="Total orders" value={(PILOT.orders + live.student).toLocaleString("en-IN")} icon={<ShoppingBag className="size-4" />} tone="blue" sub={`incl. ${live.student} from this demo`} />
        <Stat label="Completed orders" value={PILOT.completed.toLocaleString("en-IN")} icon={<CheckCircle2 className="size-4" />} tone="green" sub={`${((PILOT.completed / PILOT.orders) * 100).toFixed(1)}% completion`} />
        <Stat label="Avg. order value" value={inr(PILOT.aov)} icon={<IndianRupee className="size-4" />} tone="ink" sub="vs ₹245 typical full meal" />
        <Stat label="Repeat purchase rate" value={`${PILOT.repeat}%`} icon={<Repeat className="size-4" />} sub="ordered 2+ times in 4 weeks" />
        <Stat label="Active partners" value={PILOT.partnersActive} icon={<Store className="size-4" />} tone="blue" sub={`${PILOT.partnersOnboarding} in verification`} />
        <Stat label="Pickup success rate" value={`${PILOT.pickupSuccess}%`} icon={<MapPin className="size-4" />} tone="green" sub="collected within window" />
        <Stat label="CookSmart → basket" value={`${Math.round((FUNNEL[3].n / FUNNEL[0].n) * 100)}%`} icon={<ChefHat className="size-4" />} tone="ink" sub="preference → grocery add" />
      </div>

      <div className="mt-6 grid gap-4 [&>*]:min-w-0 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-extrabold">Revenue trend</h2>
              <p className="text-[12px] text-muted">Food value through the platform · {inr(rangeRevenue)} in last {range} days</p>
            </div>
            <div className="flex items-center gap-1.5">
              {([7, 14, 28] as const).map((r) => <Chip key={r} active={range === r} onClick={() => setRange(r)} className="h-8 px-3">{r}d</Chip>)}
              <button onClick={() => setTableView(!tableView)} aria-pressed={tableView} className={cn("grid size-8 place-items-center rounded-full ring-1 ring-line", tableView && "bg-ink text-white")} aria-label="Toggle table view"><Table2 className="size-4" /></button>
            </div>
          </div>
          {tableView ? (
            <div className="mt-3 max-h-64 overflow-y-auto">
              <table className="w-full text-[13px]">
                <thead className="sticky top-0 bg-white text-left text-[11px] uppercase tracking-wide text-faint"><tr><th className="py-1.5">Day</th><th className="py-1.5 text-right">Orders</th><th className="py-1.5 text-right">Revenue</th></tr></thead>
                <tbody className="divide-y divide-line">{series.map((d) => <tr key={d.day}><td className="py-1.5">{d.day}</td><td className="py-1.5 text-right tabular-nums">{d.orders}</td><td className="py-1.5 text-right font-semibold tabular-nums">{inr(d.revenue)}</td></tr>)}</tbody>
              </table>
            </div>
          ) : (
            <div className="mt-3 h-64" role="img" aria-label={`Revenue grew from ${inr(series[0].revenue)} to ${inr(series[series.length - 1].revenue)} per day`}>
              <ResponsiveContainer>
                <AreaChart data={series} margin={{ left: 0, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fc8019" stopOpacity={0.28} /><stop offset="100%" stopColor="#fc8019" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#ebe7e1" />
                  <XAxis dataKey="day" tick={axis} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
                  <YAxis tick={axis} axisLine={false} tickLine={false} width={52} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                  <Tooltip contentStyle={tip} formatter={(v) => [inr(Number(v)), "Revenue"]} cursor={{ stroke: "#c0560a", strokeDasharray: "3 3" }} />
                  <Area type="monotone" dataKey="revenue" stroke="#fc8019" strokeWidth={2} fill="url(#rev)" activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold">Popular dishes</h2>
            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-bold text-emerald-700">LIVE</span>
          </div>
          <p className="text-[12px] text-muted">Portions in this demo session</p>
          <div className="mt-2 h-64" role="img" aria-label={`Popular dishes: ${live.popular.map((p) => `${p.name} ${p.qty}`).join(", ")}`}>
            <ResponsiveContainer>
              <BarChart data={live.popular} layout="vertical" margin={{ left: 0, right: 16 }}>
                <CartesianGrid horizontal={false} stroke="#ebe7e1" />
                <XAxis type="number" allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11.5, fill: "#3d4152" }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "#fff5ed" }} contentStyle={tip} formatter={(v) => [`${v} portions`, "Sold"]} />
                <Bar dataKey="qty" fill="#fc8019" radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 [&>*]:min-w-0 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-extrabold">Orders by pickup window</h2>
          <p className="text-[12px] text-muted">4-week total · dinner peak drives batch planning</p>
          <div className="mt-3 h-52" role="img" aria-label="Orders peak in the 8:00 PM window">
            <ResponsiveContainer>
              <BarChart data={BY_WINDOW} margin={{ left: -16, right: 4 }}>
                <CartesianGrid vertical={false} stroke="#ebe7e1" />
                <XAxis dataKey="w" tick={axis} axisLine={false} tickLine={false} />
                <YAxis tick={axis} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "#fff5ed" }} contentStyle={tip} formatter={(v) => [`${v} orders`, "Orders"]} />
                <Bar dataKey="n" fill="#1b1e28" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="font-extrabold">CookSmart funnel</h2>
          <p className="text-[12px] text-muted">4-week totals · grocery attach is the Instamart opportunity</p>
          <ul className="mt-4 space-y-3">
            {FUNNEL.map((f) => (
              <li key={f.step}>
                <div className="flex justify-between text-[13px]"><span className="font-semibold text-ink-2">{f.step}</span><span className="font-bold tabular-nums">{f.n.toLocaleString("en-IN")} <span className="font-semibold text-faint">· {Math.round((f.n / FUNNEL[0].n) * 100)}%</span></span></div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-veg" style={{ width: `${(f.n / FUNNEL[0].n) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-4 overflow-hidden">
        <div className="flex items-center justify-between p-5 pb-3">
          <div>
            <h2 className="font-extrabold">Partner performance</h2>
            <p className="text-[12px] text-muted">30-day figures are illustrative · “Today” columns are live from this session</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13.5px]">
            <thead className="bg-cream text-left text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-2.5 font-bold">Partner</th>
                <th className="px-3 py-2.5 text-right font-bold">Orders (30d)</th>
                <th className="px-3 py-2.5 text-right font-bold">Today</th>
                <th className="px-3 py-2.5 text-right font-bold">Revenue today</th>
                <th className="px-3 py-2.5 text-right font-bold">Rating</th>
                <th className="px-3 py-2.5 text-right font-bold">Acceptance</th>
                <th className="px-3 py-2.5 text-right font-bold">Avg prep</th>
                <th className="px-5 py-2.5 text-right font-bold">On-time pickup</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PARTNERS.map((p) => {
                const perf = PARTNER_PERF[p.id];
                const today = live.byPartner[p.id] ?? { orders: 0, revenue: 0, rejected: 0 };
                return (
                  <tr key={p.id}>
                    <td className="px-5 py-3"><p className="flex items-center gap-1.5 font-bold">{p.name} <ShieldCheck className="size-3.5 text-veg" /></p><p className="text-[12px] text-muted">{p.kitchenType} · hygiene {p.hygieneScore}/5</p></td>
                    <td className="px-3 py-3 text-right tabular-nums">{perf.orders30.toLocaleString("en-IN")}</td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{today.orders}</td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{inr(today.revenue)}</td>
                    <td className="px-3 py-3 text-right"><span className="inline-flex items-center gap-1 font-semibold"><Star className="size-3.5 fill-amber-400 text-amber-400" />{p.rating}</span></td>
                    <td className="px-3 py-3 text-right"><Pct v={perf.accept} /></td>
                    <td className="px-3 py-3 text-right tabular-nums">{perf.prep} min</td>
                    <td className="px-5 py-3 text-right"><Pct v={perf.onTime} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Live: orders in session" value={live.orders} icon={<ShoppingBag className="size-4" />} tone="ink" />
        <Stat label="Live: food value" value={inr(live.revenue)} icon={<IndianRupee className="size-4" />} tone="ink" />
        <Stat label="Live: collected" value={live.collected} icon={<CheckCircle2 className="size-4" />} tone="ink" />
        <Stat label="Live: from student demo" value={live.student} icon={<Users className="size-4" />} tone="ink" />
      </div>
    </div>
  );
}

function Pct({ v }: { v: number }) {
  // status-coloured with a text label, never colour alone
  const good = v >= 95, warn = v < 93;
  return <span className={cn("rounded-md px-1.5 py-0.5 text-[12px] font-bold", good ? "bg-emerald-50 text-emerald-700" : warn ? "bg-amber-50 text-amber-700" : "bg-sand text-ink-2")}>{v}%</span>;
}
