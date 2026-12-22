"use client";

import { createContext, Fragment, Suspense, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import type { OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

// ---------- Toasts ----------
type Toast = { id: number; text: string; tone: "success" | "info" | "error" };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

function ToastHost({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-8" aria-live="polite">
      {toasts.map((t) => {
        const Icon = t.tone === "success" ? CheckCircle2 : t.tone === "error" ? XCircle : Info;
        return (
          <div key={t.id} className="animate-pop flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-white shadow-lift">
            <Icon className={cn("size-4", t.tone === "success" ? "text-emerald-400" : t.tone === "error" ? "text-red-400" : "text-brand-300")} />
            {t.text}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Kitchen simulator: auto-advances student orders while autoSimulate is on ----------
const DWELL_MS: Partial<Record<OrderStatus, number>> = { placed: 5000, confirmed: 7000, preparing: 14000 };

function OrderSimulator() {
  useEffect(() => {
    const t = setInterval(() => {
      const { orders, autoSimulate, advance } = useStore.getState();
      if (!autoSimulate) return;
      const now = Date.now();
      for (const o of orders) {
        if (o.source !== "student") continue;
        const dwell = DWELL_MS[o.status];
        if (!dwell) continue;
        const last = o.history[o.history.length - 1]?.at ?? o.createdAt;
        if (now - last >= dwell) advance(o.id);
      }
    }, 1000);
    return () => clearInterval(t);
  }, []);
  return null;
}

function Splash() {
  return (
    <div className="fixed inset-0 grid place-items-center bg-cream">
      <div className="flex flex-col items-center gap-3">
        <div className="grid size-14 place-items-center rounded-2xl bg-brand-500 text-2xl font-extrabold text-white shadow-lift">C</div>
        <div className="h-1 w-24 overflow-hidden rounded-full bg-sand">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-brand-400" />
        </div>
      </div>
    </div>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const hydrated = useStore((s) => s.hydrated);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  useEffect(() => {
    const done = () => {
      useStore.setState({ hydrated: true });
      useStore.getState().seed();
    };
    const unsub = useStore.persist.onFinishHydration(done);
    useStore.persist.rehydrate();
    if (useStore.persist.hasHydrated()) done();
    return unsub;
  }, []);

  const push = useCallback((text: string, tone: Toast["tone"] = "success") => {
    const id = ++idRef.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {/* Always render children (Next validates every segment for instant navigation); remount once
          the persisted demo state has loaded so useState initialisers see the real session/cart. */}
      <Fragment key={hydrated ? "ready" : "loading"}>
        <div aria-hidden={!hydrated} className={hydrated ? undefined : "invisible"}>
          <Suspense fallback={<Splash />}>{children}</Suspense>
        </div>
      </Fragment>
      {!hydrated && <Splash />}
      <OrderSimulator />
      <ToastHost toasts={toasts} />
    </ToastCtx.Provider>
  );
}
