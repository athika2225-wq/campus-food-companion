"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DISHES } from "@/data/catalog";
import { DEFAULT_PREFS } from "./cooksmart";
import { seedOrders } from "./seed";
import type { CartLine, Dish, GroceryCartLine, Order, OrderStatus, PickupSlot, Preferences } from "./types";
import { computeBill, makeOrderId, makePickupCode } from "./utils";

export const STATUS_FLOW: OrderStatus[] = ["placed", "confirmed", "preparing", "ready", "collected"];

export interface Session {
  onboarded: boolean;
  campusId: string;
  hostel: string;
  name: string;
  guest: boolean;
}

interface State {
  hydrated: boolean;
  seeded: boolean;
  session: Session;
  cart: CartLine[];
  dishes: Dish[];
  orders: Order[];
  grocery: GroceryCartLine[];
  prefs: Preferences;
  autoSimulate: boolean;
  activePartnerId: string;

  setSession: (s: Partial<Session>) => void;
  // cart
  setQty: (dishId: string, qty: number) => void;
  add: (dishId: string, qty?: number) => void;
  clearCart: () => void;
  placeOrder: (args: { pickupPointId: string; slot: PickupSlot; note?: string }) => Order | null;
  // orders
  setStatus: (orderId: string, status: OrderStatus) => void;
  advance: (orderId: string) => void;
  verifyPickup: (orderId: string, code: string) => boolean;
  // partner menu
  updateDish: (id: string, patch: Partial<Dish>) => void;
  addDish: (dish: Dish) => void;
  setActivePartner: (id: string) => void;
  // grocery
  addGrocery: (productId: string, qty?: number, recipeId?: string) => void;
  setGroceryQty: (productId: string, qty: number) => void;
  swapGrocery: (fromId: string, toId: string) => void;
  clearGrocery: () => void;
  // misc
  setPrefs: (p: Preferences) => void;
  setAutoSimulate: (v: boolean) => void;
  seed: () => void;
  resetDemo: () => void;
}

const initialSession: Session = { onboarded: false, campusId: "iit-kgp", hostel: "Nehru Hall", name: "", guest: true };

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      hydrated: false,
      seeded: false,
      session: initialSession,
      cart: [],
      dishes: DISHES,
      orders: [],
      grocery: [],
      prefs: DEFAULT_PREFS,
      autoSimulate: true,
      activePartnerId: "annapurna",

      setSession: (s) => set({ session: { ...get().session, ...s } }),

      setQty: (dishId, qty) =>
        set((st) => {
          const dish = st.dishes.find((d) => d.id === dishId);
          const max = dish ? Math.min(dish.stock, 10) : 10;
          const q = Math.max(0, Math.min(qty, max));
          const exists = st.cart.some((l) => l.dishId === dishId);
          if (q === 0) return { cart: st.cart.filter((l) => l.dishId !== dishId) };
          return { cart: exists ? st.cart.map((l) => (l.dishId === dishId ? { ...l, qty: q } : l)) : [...st.cart, { dishId, qty: q }] };
        }),
      add: (dishId, qty = 1) => {
        const cur = get().cart.find((l) => l.dishId === dishId)?.qty ?? 0;
        get().setQty(dishId, cur + qty);
      },
      clearCart: () => set({ cart: [] }),

      placeOrder: ({ pickupPointId, slot, note }) => {
        const st = get();
        const dishMap = Object.fromEntries(st.dishes.map((d) => [d.id, d]));
        const lines = st.cart.filter((l) => dishMap[l.dishId]?.available);
        if (lines.length === 0) return null;
        const now = Date.now();
        const order: Order = {
          id: makeOrderId(),
          code: makePickupCode(),
          items: lines.map((l) => {
            const d = dishMap[l.dishId];
            return { dishId: d.id, name: d.name, price: d.price, qty: l.qty, partnerId: d.partnerId, image: d.image, diet: d.diet };
          }),
          bill: computeBill(lines, dishMap),
          pickupPointId,
          slot,
          status: "placed",
          history: [{ status: "placed", at: now }],
          createdAt: now,
          studentName: st.session.name || "Guest student",
          hostel: st.session.hostel,
          source: "student",
          note,
        };
        // decrement stock
        const dishes = st.dishes.map((d) => {
          const l = lines.find((x) => x.dishId === d.id);
          return l ? { ...d, stock: Math.max(0, d.stock - l.qty) } : d;
        });
        set({ orders: [order, ...st.orders], cart: [], dishes });
        return order;
      },

      setStatus: (orderId, status) =>
        set((st) => ({
          orders: st.orders.map((o) =>
            o.id === orderId && o.status !== status ? { ...o, status, history: [...o.history, { status, at: Date.now() }] } : o,
          ),
        })),
      advance: (orderId) => {
        const o = get().orders.find((x) => x.id === orderId);
        if (!o || o.status === "rejected" || o.status === "collected") return;
        const next = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1];
        if (next) get().setStatus(orderId, next);
      },
      verifyPickup: (orderId, code) => {
        const o = get().orders.find((x) => x.id === orderId);
        if (!o || o.code !== code.trim() || o.status !== "ready") return false;
        get().setStatus(orderId, "collected");
        return true;
      },

      updateDish: (id, patch) => set((st) => ({ dishes: st.dishes.map((d) => (d.id === id ? { ...d, ...patch } : d)) })),
      addDish: (dish) => set((st) => ({ dishes: [dish, ...st.dishes] })),
      setActivePartner: (id) => set({ activePartnerId: id }),

      addGrocery: (productId, qty = 1, recipeId) =>
        set((st) => {
          const ex = st.grocery.find((g) => g.productId === productId);
          return {
            grocery: ex
              ? st.grocery.map((g) => (g.productId === productId ? { ...g, qty: Math.min(g.qty + qty, 20) } : g))
              : [...st.grocery, { productId, qty, recipeId }],
          };
        }),
      setGroceryQty: (productId, qty) =>
        set((st) => ({
          grocery: qty <= 0 ? st.grocery.filter((g) => g.productId !== productId) : st.grocery.map((g) => (g.productId === productId ? { ...g, qty: Math.min(qty, 20) } : g)),
        })),
      swapGrocery: (fromId, toId) =>
        set((st) => {
          const from = st.grocery.find((g) => g.productId === fromId);
          if (!from) return {};
          const rest = st.grocery.filter((g) => g.productId !== fromId);
          const existing = rest.find((g) => g.productId === toId);
          return {
            grocery: existing
              ? rest.map((g) => (g.productId === toId ? { ...g, qty: g.qty + from.qty } : g))
              : [...rest, { ...from, productId: toId }],
          };
        }),
      clearGrocery: () => set({ grocery: [] }),

      setPrefs: (prefs) => set({ prefs }),
      setAutoSimulate: (autoSimulate) => set({ autoSimulate }),
      seed: () => {
        if (get().seeded) return;
        set((st) => ({ orders: [...st.orders.filter((o) => o.source === "student"), ...seedOrders()], seeded: true }));
      },
      resetDemo: () => {
        set({
          session: initialSession, cart: [], dishes: DISHES, orders: seedOrders(), grocery: [],
          prefs: DEFAULT_PREFS, autoSimulate: true, activePartnerId: "annapurna", seeded: true,
        });
      },
    }),
    {
      name: "cfc-demo-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => {
        const { hydrated, ...rest } = s;
        void hydrated; // runtime-only flag, never persisted
        return rest;
      },
    },
  ),
);

export const useDishMap = () => {
  const dishes = useStore((s) => s.dishes);
  return Object.fromEntries(dishes.map((d) => [d.id, d])) as Record<string, Dish>;
};

export const useCartCount = () => useStore((s) => s.cart.reduce((n, l) => n + l.qty, 0));
export const useGroceryCount = () => useStore((s) => s.grocery.reduce((n, l) => n + l.qty, 0));
