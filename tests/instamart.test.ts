import { beforeEach, expect, it } from "vitest";
import { addToCart, clearCart, getAddresses, getCart, searchProducts, setCartQuantity } from "@/lib/swiggy/instamart";
import { listLiveTools } from "@/lib/swiggy/mcp";
import { signIn, withMock } from "./helpers";

const ctx = withMock();
beforeEach(async () => { await signIn(); });
const line = (n: string, quantity = 1) => ({ spinId: `spin-${n}`, skuId: `sku-${n}`, quantity });
const updates = () => ctx.mock.state.calls.filter((c) => c.name === "update_cart");

it("lists addresses without phone numbers and asks the user to choose", async () => {
  const result = await getAddresses();
  expect(result.needsChoice).toBe(true);
  expect(result.addresses.map((a) => [a.id, a.suggested])).toEqual([["addr_home", true], ["addr_work", false]]);
  expect(JSON.stringify(result)).not.toContain("9999999999");
});

it("shows returned products as they are, including out-of-stock packs", async () => {
  const { variants } = await searchProducts("paneer", "addr_home");
  expect(variants).toHaveLength(2);
  expect(variants[0]).toMatchObject({ name: "TEST paneer small", pack: "200 g", price: 50.5, mrp: 60, available: true, maxQuantity: 3 });
  expect(variants[1].available).toBe(false);
});

it("returns nothing rather than inventing a product", async () => {
  expect(await searchProducts("tofu", "addr_home")).toEqual({ query: "tofu", variants: [], similar: [] });
  expect((await searchProducts("green capsicum", "addr_home")).similar).toHaveLength(2);
});

it("keeps what was already in the real cart when adding", async () => {
  ctx.mock.state.cart = [line("milk", 2)];
  const cart = await addToCart({ addressId: "addr_home", items: [line("paneer"), line("milk")] });
  expect(cart.items.map((i) => [i.spinId, i.quantity])).toEqual([["spin-milk", 3], ["spin-paneer", 1]]);
  expect(cart.toPay).toEqual({ label: "To Pay", value: "₹TEST-2" });
  expect(JSON.stringify(cart)).not.toMatch(/9999999999|Private Name/);
});

it("does not touch a cart it cannot read", async () => {
  ctx.mock.state.brokenCart = true;
  await expect(addToCart({ addressId: "addr_home", items: [line("paneer")] })).rejects.toMatchObject({ code: "unavailable" });
  expect(updates()).toHaveLength(0);
});

it("asks before emptying a cart that belongs to another address", async () => {
  ctx.mock.state.cart = [line("milk")];
  const input = { addressId: "addr_work", items: [line("paneer")] };
  await expect(addToCart(input)).rejects.toMatchObject({ code: "cart_conflict" });
  expect(ctx.mock.state.cart).toHaveLength(1);
  const cart = await addToCart({ ...input, replaceOtherAddress: true });
  expect(cart.items.map((i) => i.spinId)).toEqual(["spin-paneer"]);
});

it("says so when Instamart caps or drops an item", async () => {
  const cart = await addToCart({ addressId: "addr_home", items: [line("paneer", 5), { ...line("soldout"), name: "Sold out thing" }] });
  expect(cart.notices).toHaveLength(2);
  expect(cart.notices.join()).toMatch(/asked for 5, Instamart allowed 3/);
  expect(cart.notices.join()).toMatch(/Sold out thing is not in your cart/);
});

it("changes and removes items, clearing the cart when the last one goes", async () => {
  ctx.mock.state.cart = [line("milk", 2)];
  expect((await setCartQuantity({ addressId: "addr_home", spinId: "spin-milk", quantity: 1 })).items[0].quantity).toBe(1);
  expect((await setCartQuantity({ addressId: "addr_home", spinId: "spin-milk", quantity: 0 })).items).toEqual([]);
  expect((await clearCart()).items).toEqual([]);
});

it("reuses one connection for many calls", async () => {
  await getCart();
  await getCart();
  await searchProducts("onion", "addr_home");
  expect(ctx.mock.state.handshakes).toBe(1);
});

it("retries a brief outage and honours a short Retry-After", async () => {
  await getCart();
  ctx.mock.state.failNext = [{ status: 503 }, { status: 429, headers: { "Retry-After": "1" } }];
  expect((await getCart()).items).toEqual([]);
});

it("reports a long rate limit instead of hammering", async () => {
  await getCart();
  ctx.mock.state.failNext = [{ status: 429, headers: { "Retry-After": "60" } }];
  await expect(getCart()).rejects.toMatchObject({ code: "rate_limited", retryAfterSec: 60 });
});

it("lists live tools and marks checkout as unused", async () => {
  const tools = await listLiveTools("instamart");
  expect(tools.find((t) => t.name === "checkout")?.usedByThisApp).toBe(false);
  expect(tools.find((t) => t.name === "update_cart")?.usedByThisApp).toBe(true);
});
