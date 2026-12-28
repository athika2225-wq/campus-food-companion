import { describe, expect, it, vi } from "vitest";
import { DELETE, GET, PATCH, POST } from "@/app/api/swiggy/instamart/cart/route";
import { PRODUCTS } from "@/data/grocery";
import { INSTAMART_TERMS } from "@/data/instamart-terms";
import { RECIPES } from "@/data/recipes";
import { addToDemoCart, emptyDemoCart, setDemoQuantity } from "@/lib/demo-cart";
import { addToCart, clearCart, getAddresses, getCart, searchProducts, setCartQuantity } from "@/lib/swiggy/instamart";
import { callTool, listLiveTools, resilientFetch } from "@/lib/swiggy/mcp";
import type { InstamartVariant } from "@/lib/swiggy/types";
import { createDemoCatalog } from "../scripts/demo-catalog";
import { signIn, withMock } from "./helpers";
import { jar } from "./setup";

describe("mock mode demo journey", () => {
  const ctx = withMock(createDemoCatalog(PRODUCTS, INSTAMART_TERMS));

  it.each(RECIPES.map((r) => [r.id, r] as const))("%s: ingredients → products → cart → emptied cart", async (_, recipe) => {
    await signIn();
    const { addresses } = await getAddresses();
    const addressId = addresses[0].id;
    const picks = new Map<string, InstamartVariant>();
    for (const { productId } of recipe.ingredients) {
      const { variants } = await searchProducts(INSTAMART_TERMS[productId].query, addressId);
      expect(variants[0], productId).toMatchObject({ available: true, price: expect.any(Number) });
      picks.set(variants[0].spinId, variants[0]);
    }
    const cart = await addToCart({ addressId, items: [...picks.values()].map((v) => ({ spinId: v.spinId, skuId: v.skuId, quantity: 1 })) });
    expect(cart.items).toHaveLength(picks.size);
    expect(cart.notices).toEqual([]);
    const total = [...picks.values()].reduce((n, v) => n + v.price!, 0);
    expect(cart.toPay?.value).toBe(`₹${total + 4 + (total >= 199 ? 0 : 30)}`);
    expect((await clearCart()).items).toEqual([]);
    expect(ctx.mock.state.calls.map((c) => c.name)).not.toContain("checkout");
  });

  it("finds something for every suggested word and swap, and nothing for nonsense", async () => {
    await signIn();
    for (const t of Object.values(INSTAMART_TERMS)) {
      for (const q of [t.query, ...(t.also ?? []), ...(t.swaps ?? [])]) expect((await searchProducts(q, "demo-hostel")).variants.length, q).toBeGreaterThan(0);
    }
    expect((await searchProducts("laptop charger", "demo-hostel")).variants).toEqual([]);
  });

  it("shows the app's own photos in mock mode only", async () => {
    await signIn();
    expect((await searchProducts("paneer", "demo-hostel")).variants[0].image).toBe("/images/food/g-paneer.jpg");
    vi.stubEnv("SWIGGY_MODE", "mcp");
    await signIn();
    expect((await searchProducts("paneer", "demo-hostel")).variants[0].image).toBeUndefined();
  });
});

describe("MCP mode is read-only", () => {
  const ctx = withMock(); // the local fake stands in for staging; Swiggy is never contacted
  const start = async () => { vi.stubEnv("SWIGGY_MODE", "mcp"); await signIn(); };
  const line = { spinId: "s", skuId: "k", quantity: 1 };

  it("reads addresses and products", async () => {
    await start();
    expect((await getAddresses()).addresses).toHaveLength(2);
    expect((await searchProducts("paneer", "addr_home")).variants).toHaveLength(2);
    expect((await listLiveTools("instamart")).filter((t) => t.usedByThisApp).map((t) => t.name)).toEqual(["get_addresses", "search_products"]);
  });

  // Every other tool in https://mcp.swiggy.com/builders/docs/reference/instamart/index.md
  it.each([
    "get_cart", "update_cart", "clear_cart", "checkout", "get_payment_options", "check_payment_status", "confirm_order",
    "create_address", "delete_address", "your_go_to_items", "get_orders", "track_order", "get_delivery_status", "report_error",
  ])("blocks %s before anything is sent", async (name) => {
    await start();
    const handshakes = ctx.mock.state.handshakes;
    await expect(callTool("instamart", name as "get_cart")).rejects.toMatchObject({ code: "forbidden" });
    expect(ctx.mock.state.calls).toEqual([]);
    expect(ctx.mock.state.handshakes).toBe(handshakes);
  });

  it("refuses every cart function and cart route", async () => {
    await start();
    for (const run of [getCart, clearCart, () => addToCart({ addressId: "a", items: [line], replaceOtherAddress: true }), () => setCartQuantity({ addressId: "a", spinId: "s", quantity: 0 })]) {
      await expect(run()).rejects.toMatchObject({ code: "forbidden" });
    }
    const send = (method: string, body?: unknown) => new Request("http://localhost:3000/api/swiggy/instamart/cart", { method, headers: { host: "localhost:3000", origin: "http://localhost:3000" }, body: body ? JSON.stringify(body) : undefined });
    expect((await GET(send("GET"))).status).toBe(403);
    expect((await POST(send("POST", { addressId: "a", items: [line] }))).status).toBe(403);
    expect((await PATCH(send("PATCH", { addressId: "a", spinId: "s", quantity: 1 }))).status).toBe(403);
    expect((await DELETE(send("DELETE"))).status).toBe(403);
    expect(ctx.mock.state.calls).toEqual([]);
  });

  it("does not reuse a mock sign-in", async () => {
    await signIn();
    vi.stubEnv("SWIGGY_MODE", "mcp");
    await expect(getAddresses()).rejects.toMatchObject({ code: "auth_required" });
    expect([...jar.keys()].every((k) => k.includes("_mock"))).toBe(true);
  });

  it("does not follow a redirect to another server", async () => {
    const url = `${process.env.SWIGGY_MCP_BASE_URL}/auth/authorize?redirect_uri=https://mcp.swiggy.com/im&state=s&code_challenge=c&code_challenge_method=S256`;
    await expect(resilientFetch(url)).rejects.toThrow();
  });
});

it("payment and order tools are blocked in mock mode too", async () => {
  for (const name of ["checkout", "confirm_order", "get_payment_options", "check_payment_status"]) {
    await expect(callTool("instamart", name as "get_cart")).rejects.toMatchObject({ code: "forbidden" });
  }
});

describe("browser demo cart", () => {
  const address = { id: "a1", label: "Home", line: "Somewhere", suggested: true };
  const variant = (spinId: string, price: number | null, maxQuantity = 3): InstamartVariant => ({ spinId, skuId: `k-${spinId}`, name: spinId, brand: "", pack: "200 g", price, mrp: null, available: true, maxQuantity });

  it("adds, caps, totals, edits and removes", () => {
    const one = addToDemoCart(emptyDemoCart(), address, [{ variant: variant("x", 50.5), quantity: 2 }]);
    expect(one).toMatchObject({ addressId: "a1", address: "Somewhere", toPay: { value: "₹101" } });
    const two = addToDemoCart(one, address, [{ variant: variant("x", 50.5), quantity: 5 }, { variant: variant("y", null), quantity: 1 }]);
    expect(two.items.map((i) => i.quantity)).toEqual([3, 1]);
    expect(two.toPay?.value).toBe("₹151.50");
    expect(two.notices.join()).toMatch(/without a price/);
    expect(one.items[0].quantity).toBe(2);
    const none = setDemoQuantity(setDemoQuantity(two, "x", 0), "y", 0);
    expect(none).toMatchObject({ items: [], toPay: null, notices: [] });
  });
});
