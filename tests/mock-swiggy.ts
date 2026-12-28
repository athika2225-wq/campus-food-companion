// A stand-in for Swiggy's OAuth + Instamart MCP server. Tests use its obviously fake TEST products;
// `npm run demo` passes in a demo catalogue. The app itself never loads this file, it only talks to it over HTTP.
import { createHash, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import type { DemoCatalog } from "../scripts/demo-catalog";

type Line = { spinId: string; skuId: string; quantity: number };

export function createMock(catalog?: DemoCatalog) {
  const state = {
    cart: [] as Line[],
    cartAddress: "addr_home",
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

  const issue = () => {
    const access = `access-${randomUUID()}`;
    const refresh = `refresh-${randomUUID()}`;
    state.validTokens.add(access);
    state.refreshTokens.add(refresh);
    return { access_token: access, refresh_token: refresh, token_type: "Bearer", expires_in: state.expiresIn };
  };

  const product = (q: string, stock = true) => ({
    displayName: `TEST ${q}`, brand: "TestBrand", inStock: true, isAvail: true, productId: `p-${q}`, parentProductId: `pp-${q}`,
    variations: [
      { spinId: `spin-${q}-s`, skuId: `sku-${q}-s`, quantityDescription: "200 g", displayName: `TEST ${q} small`, brandName: "TestBrand", price: { mrp: 60, offerPrice: 50.5 }, isInStockAndAvailable: stock, maxQuantity: 3 },
      { spinId: `spin-${q}-l`, skuId: `sku-${q}-l`, quantityDescription: "1 kg", displayName: `TEST ${q} large`, brandName: "TestBrand", price: { mrp: 200, offerPrice: 180 }, isInStockAndAvailable: false },
    ],
  });
  const demoCartView = (c: DemoCatalog) => {
    const address = state.addresses.find((a) => a.id === state.cartAddress);
    return {
      selectedAddress: address?.addressLine,
      selectedAddressDetails: { id: state.cartAddress, address: address?.addressLine ?? "" },
      items: state.cart.map((l) => ({ ...l, ...c.cartItem(l.spinId) })),
      billBreakdown: c.bill(state.cart),
    };
  };
  const cartView = () => catalog ? demoCartView(catalog) : ({
    selectedAddress: `TEST ${state.cartAddress}`,
    selectedAddressDetails: { id: state.cartAddress, address: "TEST", area: "TEST", name: "Private Name", mobile: "9999999999" },
    cartTotalAmount: "₹0",
    items: state.cart.map((l) => ({ ...l, productId: "p", itemName: `Item ${l.spinId}`, isInStockAndAvailable: true, mrp: 60, discountedFinalPrice: 50.5 })),
    billBreakdown: { lineItems: [{ label: "Item Total", value: "₹TEST" }], toPay: { label: "To Pay", value: `₹TEST-${state.cart.length}` } },
  });

  const tools: Record<string, { props: string[]; required?: string[]; run: (a: Record<string, unknown>) => unknown }> = {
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
    get_cart: { props: [], run: () => (state.brokenCart ? { items: "??" } : cartView()) },
    update_cart: {
      props: ["selectedAddressId", "items"], required: ["items"],
      run: ({ items, selectedAddressId }) => {
        const all = items as Line[];
        if (catalog) {
          state.cart = all.filter((i) => catalog.cartItem(i.spinId));
          state.cartAddress = String(selectedAddressId);
          return cartView();
        }
        state.cart = all.filter((i) => !i.spinId.includes("soldout")).map((i) => ({ ...i, quantity: Math.min(i.quantity, 3) }));
        state.cartAddress = String(selectedAddressId);
        const capped = all.filter((i) => i.quantity > 3).map((i) => ({ spinId: i.spinId, itemName: `Item ${i.spinId}`, requestedQuantity: i.quantity, cappedQuantity: 3 }));
        return { ...cartView(), reducedQuantityItems: capped };
      },
    },
    clear_cart: { props: [], run: () => { state.cart = []; return { verified: true }; } },
    checkout: { props: ["addressId"], required: ["addressId"], run: () => { throw new Error("checkout must never be called"); } },
  };

  const mcp = () => {
    const server = new Server({ name: "mock-im", version: "0" }, { capabilities: { tools: {} } });
    server.setRequestHandler(ListToolsRequestSchema, () => ({
      tools: Object.entries(tools).map(([name, t]) => ({ name, inputSchema: { type: "object" as const, properties: Object.fromEntries(t.props.map((p) => [p, {}])), required: t.required ?? [] } })),
    }));
    server.setRequestHandler(CallToolRequestSchema, ({ params }) => {
      const args = params.arguments ?? {};
      state.calls.push({ name: params.name, args });
      return { content: [{ type: "text" as const, text: "Prose summary, not JSON" }], structuredContent: tools[params.name].run(args) as Record<string, unknown> };
    });
    return server;
  };

  const readBody = async (req: IncomingMessage) => {
    let s = "";
    for await (const c of req) s += c;
    return s;
  };

  const http = createServer(async (req, res) => {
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
      const back = new URL(redirect);
      back.searchParams.set("code", code);
      back.searchParams.set("state", url.searchParams.get("state")!);
      return res.writeHead(302, { Location: back.href }).end();
    }
    if (url.pathname === "/auth/token") {
      const form = new URLSearchParams(await readBody(req));
      if (form.get("grant_type") === "refresh_token") {
        state.refreshes++;
        return state.refreshTokens.delete(form.get("refresh_token") ?? "") ? json(200, issue()) : json(401, { error: "invalid_grant", error_description: "Refresh token invalid" });
      }
      const saved = state.codes.get(form.get("code") ?? "");
      state.codes.delete(form.get("code") ?? "");
      const challenge = createHash("sha256").update(form.get("code_verifier") ?? "").digest("base64url");
      if (!saved || saved.challenge !== challenge || saved.redirect !== form.get("redirect_uri")) return json(400, { error: "invalid_grant" });
      return json(200, issue());
    }
    if (url.pathname === "/auth/logout") return json(200, {});
    if (url.pathname === "/im") {
      if (req.method !== "POST") return json(405, { error: "method not allowed" });
      const failure = state.failNext.shift();
      if (failure) return json(failure.status, { error: "injected" }, failure.headers);
      if (!state.validTokens.has((req.headers.authorization ?? "").replace("Bearer ", ""))) return json(401, { error: "invalid_token" });
      const body = JSON.parse(await readBody(req));
      if (body.method === "initialize") state.handshakes++;
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      await mcp().connect(transport);
      return transport.handleRequest(req, res, body);
    }
    return json(404, {});
  });

  return {
    state,
    listen: (port = 0) => new Promise<string>((ok, fail) => http.once("error", fail).listen(port, "localhost", () => ok(`http://localhost:${(http.address() as { port: number }).port}`))),
    close: () => new Promise((ok) => { http.closeAllConnections(); http.close(ok); }),
  };
}
