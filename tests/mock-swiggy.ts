// A stand-in for Swiggy's OAuth + Instamart MCP server. Tests use its obviously fake TEST products;
// `npm run demo` passes in a demo catalogue. The app itself never loads this file, it only talks to it over HTTP.
import { createHash, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import type { DemoCatalog } from "../scripts/demo-catalog";

type Line = { spinId: string; skuId: string; quantity: number };
type Cart = { lines: Line[]; addressId: string };

/** The demo can stay online for weeks, so old entries are dropped instead of filling the memory. */
const MAX_KEPT = 5000;
const dropOldest = (kept: Set<string> | Map<string, unknown>) => { if (kept.size > MAX_KEPT) kept.delete(kept.keys().next().value!); };

export function createMock(catalog?: DemoCatalog) {
  const state = {
    /** One cart per sign-in, so visitors never see each other's items. */
    carts: new Map<string, Cart>(),
    lastVisitor: "",
    /** Shortcut for tests with a single visitor: the cart of whoever signed in last. */
    get cart() { return cartOf(this.lastVisitor).lines; },
    set cart(lines: Line[]) { cartOf(this.lastVisitor).lines = lines; },
    addresses: catalog?.addresses ?? [
      { id: "addr_home", addressLine: "TEST Room 1, Test Hostel", phoneNumber: "9999999999", addressCategory: "Home" },
      { id: "addr_work", addressLine: "TEST Lab 2", phoneNumber: "9999999999", addressCategory: "Work" },
    ],
    validTokens: new Set<string>(),
    refreshTokens: new Set<string>(),
    codes: new Map<string, { challenge: string; redirect: string }>(),
    calls: [] as { name: string; args: Record<string, unknown> }[],
    handshakes: 0,
    refreshes: 0,
    expiresIn: 432000,
    failNext: [] as { status: number; headers?: Record<string, string> }[],
    brokenCart: false,
  };

  const cartOf = (visitor: string): Cart => {
    let cart = state.carts.get(visitor);
    if (!cart) {
      state.carts.set(visitor, (cart = { lines: [], addressId: "addr_home" }));
      dropOldest(state.carts);
    }
    return cart;
  };

  // Tokens look like "access.<visitor>.<random>" and are only trusted when they are in the lists above.
  const visitorOf = (token: string) => token.split(".")[1];
  const issue = (visitor: string) => {
    const access = `access.${visitor}.${randomUUID()}`;
    const refresh = `refresh.${visitor}.${randomUUID()}`;
    state.validTokens.add(access);
    state.refreshTokens.add(refresh);
    dropOldest(state.validTokens);
    dropOldest(state.refreshTokens);
    return { access_token: access, refresh_token: refresh, token_type: "Bearer", expires_in: state.expiresIn };
  };

  const product = (q: string, stock = true) => ({
    displayName: `TEST ${q}`, brand: "TestBrand", inStock: true, isAvail: true, productId: `p-${q}`, parentProductId: `pp-${q}`,
    variations: [
      { spinId: `spin-${q}-s`, skuId: `sku-${q}-s`, quantityDescription: "200 g", displayName: `TEST ${q} small`, brandName: "TestBrand", price: { mrp: 60, offerPrice: 50.5 }, isInStockAndAvailable: stock, maxQuantity: 3 },
      { spinId: `spin-${q}-l`, skuId: `sku-${q}-l`, quantityDescription: "1 kg", displayName: `TEST ${q} large`, brandName: "TestBrand", price: { mrp: 200, offerPrice: 180 }, isInStockAndAvailable: false },
    ],
  });
  const demoCartView = (c: DemoCatalog, cart: Cart) => {
    const address = state.addresses.find((a) => a.id === cart.addressId);
    return {
      selectedAddress: address?.addressLine,
      selectedAddressDetails: { id: cart.addressId, address: address?.addressLine ?? "" },
      items: cart.lines.map((l) => ({ ...l, ...c.cartItem(l.spinId) })),
      billBreakdown: c.bill(cart.lines),
    };
  };
  const cartView = (cart: Cart) => catalog ? demoCartView(catalog, cart) : ({
    selectedAddress: `TEST ${cart.addressId}`,
    selectedAddressDetails: { id: cart.addressId, address: "TEST", area: "TEST", name: "Private Name", mobile: "9999999999" },
    cartTotalAmount: "₹0",
    items: cart.lines.map((l) => ({ ...l, productId: "p", itemName: `Item ${l.spinId}`, isInStockAndAvailable: true, mrp: 60, discountedFinalPrice: 50.5 })),
    billBreakdown: { lineItems: [{ label: "Item Total", value: "₹TEST" }], toPay: { label: "To Pay", value: `₹TEST-${cart.lines.length}` } },
  });

  const tools: Record<string, { props: string[]; required?: string[]; run: (a: Record<string, unknown>, cart: Cart) => unknown }> = {
    get_addresses: { props: ["page"], run: () => ({ addresses: state.addresses, pagination: { hasMore: false }, resolution: { defaultAddressId: state.addresses[0]?.id } }) },
    search_products: {
      props: ["query", "addressId", "offset"], required: ["query"],
      run: ({ query }) => {
        const q = String(query);
        if (catalog) return { products: catalog.search(q), nextOffset: "" };
        if (q === "tofu") return { products: [], nextOffset: "" };
        if (q === "green capsicum") return { products: [product(q, false)], similarProducts: [product("red capsicum")], nextOffset: "" };
        return { products: [product(q), { displayName: "malformed" }], nextOffset: "" };
      },
    },
    get_cart: { props: [], run: (_, cart) => (state.brokenCart ? { items: "??" } : cartView(cart)) },
    update_cart: {
      props: ["selectedAddressId", "items"], required: ["items"],
      run: ({ items, selectedAddressId }, cart) => {
        const all = items as Line[];
        if (catalog) {
          cart.lines = all.filter((i) => catalog.cartItem(i.spinId));
          cart.addressId = String(selectedAddressId);
          return cartView(cart);
        }
        cart.lines = all.filter((i) => !i.spinId.includes("soldout")).map((i) => ({ ...i, quantity: Math.min(i.quantity, 3) }));
        cart.addressId = String(selectedAddressId);
        const capped = all.filter((i) => i.quantity > 3).map((i) => ({ spinId: i.spinId, itemName: `Item ${i.spinId}`, requestedQuantity: i.quantity, cappedQuantity: 3 }));
        return { ...cartView(cart), reducedQuantityItems: capped };
      },
    },
    clear_cart: { props: [], run: (_, cart) => { cart.lines = []; return { verified: true }; } },
    checkout: { props: ["addressId"], required: ["addressId"], run: () => { throw new Error("checkout must never be called"); } },
  };

  const mcp = (visitor: string) => {
    const server = new Server({ name: "mock-im", version: "0" }, { capabilities: { tools: {} } });
    server.setRequestHandler(ListToolsRequestSchema, () => ({
      tools: Object.entries(tools).map(([name, t]) => ({ name, inputSchema: { type: "object" as const, properties: Object.fromEntries(t.props.map((p) => [p, {}])), required: t.required ?? [] } })),
    }));
    server.setRequestHandler(CallToolRequestSchema, ({ params }) => {
      const args = params.arguments ?? {};
      state.calls.push({ name: params.name, args });
      if (state.calls.length > MAX_KEPT) state.calls.shift();
      return { content: [{ type: "text" as const, text: "Prose summary, not JSON" }], structuredContent: tools[params.name].run(args, cartOf(visitor)) as Record<string, unknown> };
    });
    return server;
  };

  const readBody = async (req: IncomingMessage) => {
    let s = "";
    for await (const c of req) s += c;
    return s;
  };

  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const json = (status: number, body: unknown, headers: Record<string, string> = {}) => res.writeHead(status, { "Content-Type": "application/json", ...headers }).end(JSON.stringify(body));
    if (url.pathname === "/auth/register") {
      const meta = JSON.parse(await readBody(req));
      return json(201, { ...meta, client_id: "mock-client" });
    }
    if (url.pathname === "/auth/authorize") {
      const code = randomUUID();
      const redirect = url.searchParams.get("redirect_uri")!;
      if (url.searchParams.get("code_challenge_method") !== "S256") return json(400, { error: "invalid_request" });
      state.codes.set(code, { challenge: url.searchParams.get("code_challenge")!, redirect });
      dropOldest(state.codes);
      const back = new URL(redirect);
      back.searchParams.set("code", code);
      back.searchParams.set("state", url.searchParams.get("state")!);
      return res.writeHead(302, { Location: back.href }).end();
    }
    if (url.pathname === "/auth/token") {
      const form = new URLSearchParams(await readBody(req));
      if (form.get("grant_type") === "refresh_token") {
        state.refreshes++;
        const old = form.get("refresh_token") ?? "";
        return state.refreshTokens.delete(old) ? json(200, issue(visitorOf(old))) : json(401, { error: "invalid_grant", error_description: "Refresh token invalid" });
      }
      const saved = state.codes.get(form.get("code") ?? "");
      state.codes.delete(form.get("code") ?? "");
      const challenge = createHash("sha256").update(form.get("code_verifier") ?? "").digest("base64url");
      if (!saved || saved.challenge !== challenge || saved.redirect !== form.get("redirect_uri")) return json(400, { error: "invalid_grant" });
      state.lastVisitor = randomUUID();
      return json(200, issue(state.lastVisitor));
    }
    if (url.pathname === "/auth/logout") return json(200, {});
    if (url.pathname === "/im") {
      if (req.method !== "POST") return json(405, { error: "method not allowed" });
      const failure = state.failNext.shift();
      if (failure) return json(failure.status, { error: "injected" }, failure.headers);
      const token = (req.headers.authorization ?? "").replace("Bearer ", "");
      if (!state.validTokens.has(token)) return json(401, { error: "invalid_token" });
      const body = JSON.parse(await readBody(req));
      if (body.method === "initialize") state.handshakes++;
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      await mcp(visitorOf(token)).connect(transport);
      return transport.handleRequest(req, res, body);
    }
    return json(404, {});
  };
  // A dropped connection or bad request must not stop the whole demo.
  const http = createServer((req, res) => { handle(req, res).catch(() => res.destroy()); });

  return {
    state,
    listen: (port = 0) => new Promise<string>((ok, fail) => http.once("error", fail).listen(port, "localhost", () => ok(`http://localhost:${(http.address() as { port: number }).port}`))),
    close: () => new Promise((ok) => { http.closeAllConnections(); http.close(ok); }),
  };
}
