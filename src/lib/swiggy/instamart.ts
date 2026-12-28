import "server-only";
import { z } from "zod";
import { swiggyMode } from "./config";
import { SwiggyError } from "./errors";
import { callTool } from "./mcp";
import type { CartItemInput, InstamartCart, InstamartCartItem, InstamartSearch, InstamartVariant, SwiggyAddress } from "./types";

// ---------- Reading live payloads ----------
// Output schemas: https://mcp.swiggy.com/builders/docs/reference/instamart/
// Identifiers must be present. A missing display field stays empty; it is never filled with a made-up value.

const text = z.string().catch("");
const optionalText = z.string().min(1).optional().catch(undefined);
const amount = z.preprocess((v) => (typeof v === "string" && v.trim() ? Number(v.replace(/[₹,\s]/g, "")) : v), z.number().finite().nonnegative().nullable()).catch(null);
const localImage = /^\/images\/food\/[\w-]+\.jpg$/; // this app's own photos, used by the mock catalogue
const image = z.string().refine((s) => (URL.canParse(s) && s.startsWith("https://")) || (swiggyMode() === "mock" && localImage.test(s))).optional().catch(undefined);
const limit = z.number().int().positive().optional().catch(undefined);

/** Keeps valid entries and drops malformed ones, so one odd product cannot break a whole result. */
const listOf = <T extends z.ZodType>(item: T) =>
  z.array(z.unknown()).catch([]).transform((xs) => xs.flatMap((x) => {
    const r = item.safeParse(x);
    return r.success ? [r.data as z.output<T>] : [];
  }));

const variation = z.object({
  spinId: z.string().min(1),
  skuId: z.string().min(1),
  quantityDescription: text,
  displayName: text,
  brandName: text,
  price: z.object({ mrp: amount, offerPrice: amount, unitLevelPrice: optionalText }).catch({ mrp: null, offerPrice: null, unitLevelPrice: undefined }),
  isInStockAndAvailable: z.boolean().catch(false),
  imageUrl: image,
  maxQuantity: limit,
  sla: z.object({ value: z.coerce.string(), unit: text }).optional().catch(undefined),
});
const product = z.object({ displayName: text, brand: text, inStock: z.boolean().catch(true), isAvail: z.boolean().catch(true), variations: listOf(variation) });

const cartItem = z.object({
  spinId: z.string().min(1),
  skuId: z.string().min(1),
  itemName: text,
  itemVariant: optionalText,
  quantity: z.number().int().nonnegative(),
  isInStockAndAvailable: z.boolean().catch(false),
  mrp: amount,
  discountedFinalPrice: amount,
  imageUrl: image,
  maxQuantity: limit,
});
const billLine = z.object({ label: z.string(), value: z.coerce.string() });

const cartSchema = z.object({
  // Strict on purpose: treating an unreadable cart as empty would let the next update erase the user's real items.
  items: z.array(cartItem).optional(),
  cartAbsent: z.boolean().optional().catch(undefined),
  selectedAddress: optionalText,
  selectedAddressDetails: z.object({ id: optionalText, address: optionalText, annotation: optionalText, category: optionalText }).optional().catch(undefined),
  billBreakdown: z.object({ lineItems: listOf(billLine), toPay: billLine.nullable().catch(null) }).optional().catch(undefined),
  unserviceableItems: listOf(cartItem).optional(),
  addressWarning: optionalText,
  cartWarning: z.object({ message: optionalText }).optional().catch(undefined),
  removedOutOfStockItems: listOf(cartItem).optional(),
  reducedQuantityItems: listOf(z.object({ itemName: text, requestedQuantity: z.number(), cappedQuantity: z.number(), reason: optionalText })).optional(),
});
type RawCart = z.output<typeof cartSchema>;

function toVariants(products: z.output<typeof product>[]): InstamartVariant[] {
  return products.flatMap((p) =>
    p.variations.map((v) => ({
      spinId: v.spinId,
      skuId: v.skuId,
      name: v.displayName || p.displayName,
      brand: v.brandName || p.brand,
      pack: v.quantityDescription,
      price: v.price.offerPrice,
      mrp: v.price.mrp,
      unitPrice: v.price.unitLevelPrice,
      available: v.isInStockAndAvailable && p.inStock && p.isAvail,
      image: v.imageUrl,
      maxQuantity: v.maxQuantity,
      eta: v.sla?.value ? `${v.sla.value} ${v.sla.unit}`.trim() : undefined,
    })),
  );
}

const toItem = (i: z.output<typeof cartItem>): InstamartCartItem => ({
  spinId: i.spinId, skuId: i.skuId, name: i.itemName, variant: i.itemVariant, quantity: i.quantity,
  available: i.isInStockAndAvailable, price: i.discountedFinalPrice, mrp: i.mrp, image: i.imageUrl, maxQuantity: i.maxQuantity,
});

function parseCart(data: Record<string, unknown>): RawCart {
  const parsed = cartSchema.safeParse(data);
  if (!parsed.success || (!parsed.data.items && !parsed.data.cartAbsent)) {
    throw new SwiggyError("unavailable", "Swiggy returned a cart this app could not read, so nothing was changed.");
  }
  return parsed.data;
}

function toCart(raw: RawCart, notices: string[] = []): InstamartCart {
  return {
    items: (raw.items ?? []).filter((i) => i.quantity > 0).map(toItem),
    unserviceable: (raw.unserviceableItems ?? []).map(toItem),
    addressId: raw.selectedAddressDetails?.id,
    address: raw.selectedAddress ?? raw.selectedAddressDetails?.annotation ?? raw.selectedAddressDetails?.address,
    bill: raw.billBreakdown?.lineItems ?? [],
    toPay: raw.billBreakdown?.toPay ?? null,
    warnings: [raw.addressWarning, raw.cartWarning?.message].filter((w): w is string => !!w),
    notices,
  };
}

// ---------- Operations ----------

export async function getAddresses(): Promise<{ addresses: SwiggyAddress[]; needsChoice: boolean }> {
  const schema = z.object({
    addresses: listOf(z.object({ id: z.string().min(1), addressLine: text, addressCategory: optionalText, addressTag: optionalText })),
    pagination: z.object({ hasMore: z.boolean() }).optional().catch(undefined),
    resolution: z.object({ defaultAddressId: optionalText }).optional().catch(undefined),
  });
  const addresses: SwiggyAddress[] = [];
  let suggestedId: string | undefined;
  for (let page = 1; page <= 5; page++) {
    const data = schema.parse(await callTool("instamart", "get_addresses", { page }));
    suggestedId ??= data.resolution?.defaultAddressId;
    for (const a of data.addresses) {
      if (addresses.some((x) => x.id === a.id)) continue;
      addresses.push({ id: a.id, label: a.addressTag ?? a.addressCategory ?? "Saved address", line: a.addressLine, suggested: a.id === suggestedId });
    }
    if (!data.pagination?.hasMore) break;
  }
  return { addresses, needsChoice: addresses.length !== 1 };
}

export async function searchProducts(query: string, addressId: string): Promise<InstamartSearch> {
  const data = await callTool("instamart", "search_products", { query, addressId });
  if (!Array.isArray(data.products)) throw new SwiggyError("unavailable", "Swiggy returned search results this app could not read.");
  return {
    query,
    variants: toVariants(listOf(product).parse(data.products)),
    similar: toVariants(listOf(product).parse(data.similarProducts ?? [])),
  };
}

const readCart = async () => parseCart(await callTool("instamart", "get_cart"));

export const getCart = async () => toCart(await readCart());

/** update_cart replaces the whole cart, so callers always pass the complete list they want to end up with. */
async function replaceItems(before: RawCart, wanted: Map<string, CartItemInput>, addressId: string, names: Map<string, string>): Promise<InstamartCart> {
  const items = [...wanted.values()];
  const response = await callTool("instamart", "update_cart", { selectedAddressId: addressId, items });
  const parsed = cartSchema.safeParse(response);
  const after = parsed.success && parsed.data.items && parsed.data.billBreakdown ? parsed.data : await readCart();

  const notices = (parsed.data?.reducedQuantityItems ?? []).map(
    (r) => `${r.itemName}: you asked for ${r.requestedQuantity}, Instamart allowed ${r.cappedQuantity}.${r.reason ? ` ${r.reason}` : ""}`,
  );
  for (const i of [...(before.items ?? []), ...(before.unserviceableItems ?? []), ...(parsed.data?.removedOutOfStockItems ?? [])]) names.set(i.spinId, i.itemName);
  const present = new Set((after.items ?? []).filter((i) => i.quantity > 0).map((i) => i.spinId));
  for (const { spinId } of items) {
    if (!present.has(spinId)) notices.push(`${names.get(spinId) || "One item"} is not in your cart: Instamart could not add or keep it.`);
  }
  return toCart(after, notices);
}

const currentItems = (cart: RawCart) =>
  new Map((cart.items ?? []).filter((i) => i.quantity > 0).map((i) => [i.spinId, { spinId: i.spinId, skuId: i.skuId, quantity: i.quantity }]));

/** Adds to whatever is already in the user's real Instamart cart. */
export async function addToCart(input: { addressId: string; items: (CartItemInput & { name?: string })[]; replaceOtherAddress?: boolean }): Promise<InstamartCart> {
  const before = await readCart();
  let wanted = currentItems(before);
  const cartAddress = before.selectedAddressDetails?.id;
  if (wanted.size > 0 && cartAddress && cartAddress !== input.addressId) {
    if (!input.replaceOtherAddress) {
      throw new SwiggyError("cart_conflict", `Your Instamart cart already has ${wanted.size} item(s) for a different address. Adding these will empty that cart first.`);
    }
    await callTool("instamart", "clear_cart");
    wanted = new Map();
  }
  for (const { spinId, skuId, quantity } of input.items) {
    wanted.set(spinId, { spinId, skuId, quantity: (wanted.get(spinId)?.quantity ?? 0) + quantity });
  }
  return replaceItems(before, wanted, input.addressId, new Map(input.items.map((i) => [i.spinId, i.name ?? ""])));
}

export async function setCartQuantity(input: { addressId: string; spinId: string; quantity: number }): Promise<InstamartCart> {
  const before = await readCart();
  const wanted = currentItems(before);
  const line = wanted.get(input.spinId);
  if (!line) return toCart(before, ["That item is no longer in your Instamart cart."]);
  if (input.quantity > 0) wanted.set(input.spinId, { ...line, quantity: input.quantity });
  else wanted.delete(input.spinId);
  if (wanted.size === 0) return clearCart(); // update_cart needs at least one item
  return replaceItems(before, wanted, before.selectedAddressDetails?.id ?? input.addressId, new Map());
}

export async function clearCart(): Promise<InstamartCart> {
  await callTool("instamart", "clear_cart");
  return getCart();
}
