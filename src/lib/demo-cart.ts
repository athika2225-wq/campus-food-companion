import type { InstamartCart, InstamartVariant, SwiggyAddress } from "./swiggy/types";
import { inr } from "./utils";

// The cart used in MCP mode. It lives only in this browser tab and is never sent to Swiggy.

const KEY = "demo-instamart-cart";
const money = (n: number) => inr(n, Number.isInteger(n) ? 0 : 2);

function withTotals(cart: InstamartCart): InstamartCart {
  const total = Math.round(cart.items.reduce((sum, i) => sum + (i.price ?? 0) * i.quantity, 0) * 100) / 100;
  const unpriced = cart.items.filter((i) => i.price === null).length;
  return {
    ...cart,
    toPay: cart.items.length ? { label: "Item total", value: money(total) } : null,
    notices: [
      ...(cart.items.length ? ["Swiggy's delivery and other fees are not included."] : []),
      ...(unpriced ? [`${unpriced} item(s) without a price are not counted in the total.`] : []),
    ],
  };
}

export const emptyDemoCart = (): InstamartCart => ({ items: [], unserviceable: [], bill: [], toPay: null, warnings: [], notices: [] });

export function addToDemoCart(cart: InstamartCart, address: SwiggyAddress, picks: { variant: InstamartVariant; quantity: number }[]): InstamartCart {
  const items = cart.items.map((i) => ({ ...i }));
  for (const { variant: v, quantity } of picks) {
    const max = Math.min(v.maxQuantity ?? 20, 20);
    const line = items.find((i) => i.spinId === v.spinId);
    if (line) line.quantity = Math.min(line.quantity + quantity, max);
    else items.push({ spinId: v.spinId, skuId: v.skuId, name: v.name, variant: v.pack || undefined, quantity: Math.min(quantity, max), available: v.available, price: v.price, mrp: v.mrp, image: v.image, maxQuantity: v.maxQuantity });
  }
  return withTotals({ ...cart, items, addressId: address.id, address: address.line });
}

export const setDemoQuantity = (cart: InstamartCart, spinId: string, quantity: number): InstamartCart =>
  withTotals({ ...cart, items: cart.items.map((i) => (i.spinId === spinId ? { ...i, quantity } : i)).filter((i) => i.quantity > 0) });

/** sessionStorage keeps the cart through a page refresh and forgets it when the tab closes. */
export function loadDemoCart(): InstamartCart {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as InstamartCart | null;
    return Array.isArray(saved?.items) ? saved : emptyDemoCart();
  } catch {
    return emptyDemoCart();
  }
}

export function saveDemoCart(cart: InstamartCart) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(cart));
  } catch {
    // Storage can be blocked; the cart then lasts until the page is refreshed.
  }
}
