// View models shared by the server routes and the browser. They contain only what the UI shows:
// no tokens, phone numbers or other account details.

/** mock: simulated Swiggy on this computer. mcp: Swiggy's staging server, read-only. */
export type SwiggyMode = "mock" | "mcp";

export interface SwiggyStatus {
  mode: SwiggyMode;
  configured: boolean;
  instamart: { connected: boolean };
}

export interface SwiggyAddress {
  id: string;
  label: string;
  line: string;
  suggested: boolean;
}

export interface InstamartVariant {
  spinId: string;
  skuId: string;
  name: string;
  brand: string;
  pack: string;
  price: number | null; // null when Swiggy sent no price; the UI says so instead of guessing
  mrp: number | null;
  unitPrice?: string;
  available: boolean;
  image?: string;
  maxQuantity?: number;
  eta?: string;
}

export interface InstamartSearch {
  query: string;
  variants: InstamartVariant[];
  similar: InstamartVariant[];
}

export interface InstamartCartItem {
  spinId: string;
  skuId: string;
  name: string;
  variant?: string;
  quantity: number;
  available: boolean;
  price: number | null;
  mrp: number | null;
  image?: string;
  maxQuantity?: number;
}

export interface InstamartCart {
  items: InstamartCartItem[];
  unserviceable: InstamartCartItem[];
  addressId?: string;
  address?: string;
  bill: { label: string; value: string }[];
  toPay: { label: string; value: string } | null;
  warnings: string[]; // shown word for word from Swiggy
  notices: string[]; // differences between what was asked for and what Swiggy put in the cart
}

export interface CartItemInput {
  spinId: string;
  skuId: string;
  quantity: number;
}
