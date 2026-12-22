"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ChevronRight, ClipboardList, MapPin, ShoppingBasket } from "lucide-react";
import { PICKUP_POINTS } from "@/data/catalog";
import { PRODUCT_MAP } from "@/data/grocery";
import { useStore } from "@/lib/store";
import { clockTime, cn, inr, timeAgo } from "@/lib/utils";
import { STATUS_LABEL } from "@/components/dish";
import { Card, DemoBadge, EmptyState, Img, LinkButton } from "@/components/ui";

export default function OrdersPage() {
  const all = useStore((s) => s.orders);
  const grocery = useStore((s) => s.grocery);
  const orders = useMemo(() => all.filter((o) => o.source === "student"), [all]);
  const active = orders.filter((o) => !["collected", "rejected"].includes(o.status));
  const past = orders.filter((o) => ["collected", "rejected"].includes(o.status));
  const groceryPacks = grocery.reduce((n, g) => n + g.qty, 0);
  const groceryTotal = grocery.reduce((n, g) => n + (PRODUCT_MAP[g.productId]?.price ?? 0) * g.qty, 0);

  return (
    <div className="px-4 pb-10 pt-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight">Your orders</h1>
        <DemoBadge text="Stored in this browser" />
      </div>

      {groceryPacks > 0 && (
        <Link href="/groceries" className="mt-4 flex items-center gap-3 rounded-2xl bg-emerald-50 p-3.5 ring-1 ring-emerald-100">
          <span className="grid size-10 place-items-center rounded-xl bg-veg text-white"><ShoppingBasket className="size-5" /></span>
          <div className="flex-1">
            <p className="text-sm font-bold">Grocery basket · {groceryPacks} packs · {inr(groceryTotal)}</p>
            <p className="text-[12px] text-muted">From CookSmart recipes (Instamart-style simulation)</p>
          </div>
          <ChevronRight className="size-5 text-veg" />
        </Link>
      )}

      {orders.length === 0 ? (
        <EmptyState icon={<ClipboardList className="size-7" />} title="No orders yet" text="Your Complete My Meal orders and pickup codes will appear here." action={<LinkButton href="/meal">Order a portion</LinkButton>} />
      ) : (
        <div className="mt-5 space-y-8">
          {active.length > 0 && <Group title="Active" orders={active} />}
          {past.length > 0 && <Group title="Past orders" orders={past} />}
        </div>
      )}
    </div>
  );
}

function Group({ title, orders }: { title: string; orders: ReturnType<typeof useStore.getState>["orders"] }) {
  return (
    <section>
      <h2 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-faint">{title}</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {orders.map((o) => {
          const point = PICKUP_POINTS.find((p) => p.id === o.pickupPointId);
          const tone = o.status === "ready" ? "bg-emerald-50 text-emerald-700" : o.status === "collected" ? "bg-sand text-ink-2" : o.status === "rejected" ? "bg-red-50 text-red-700" : "bg-brand-50 text-brand-700";
          return (
            <Link key={o.id} href={`/orders/${o.id}`}>
              <Card className="flex gap-3 p-3.5 transition hover:shadow-lift">
                <div className="flex -space-x-4">
                  {o.items.slice(0, 2).map((i) => <Img key={i.dishId} src={i.image} alt={i.name} className="size-14 rounded-xl ring-2 ring-white" />)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[14px] font-bold">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 text-[12px] text-muted"><MapPin className="size-3" /> {point?.name} · {o.slot.day} {o.slot.label}</p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-bold", tone)}>{STATUS_LABEL[o.status]}</span>
                    <span className="text-[12px] text-faint">{o.id} · {timeAgo(o.createdAt)} · {clockTime(o.createdAt)}</span>
                  </div>
                </div>
                <p className="text-[14px] font-extrabold">{inr(o.bill.total)}</p>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
