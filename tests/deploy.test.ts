import type { AddressInfo } from "node:net";
import { createServer } from "node:http";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { GET as callback } from "@/app/api/swiggy/callback/route";
import { GET as connect } from "@/app/api/swiggy/[service]/connect/route";
import { PRODUCTS } from "@/data/grocery";
import { INSTAMART_TERMS } from "@/data/instamart-terms";
import { isConfigured, mcpBaseUrl, swiggyMode } from "@/lib/swiggy/config";
import { addToCart, clearCart, getAddresses, getCart, searchProducts } from "@/lib/swiggy/instamart";
import { signInAddress } from "@/lib/swiggy/oauth";
import { createDemoCatalog } from "../scripts/demo-catalog";
import { demoSettings } from "../scripts/demo-settings";
import { signIn, withMock } from "./helpers";
import { createMock } from "./mock-swiggy";
import { jar } from "./setup";

const PUBLIC = "https://campus-demo.onrender.com";

describe("1. mock mode in a production build", () => {
  const inProduction = (mode: string, url: string) => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_BASE_URL", PUBLIC);
    vi.stubEnv("SWIGGY_MODE", mode);
    vi.stubEnv("SWIGGY_MCP_BASE_URL", url);
  };
  it("works with the demo's own mock server", () => {
    for (const url of ["", "http://localhost:4010"]) {
      inProduction("mock", url);
      expect(mcpBaseUrl()).toBe("http://localhost:4010");
      expect(isConfigured()).toBe(true);
    }
  });
  it.each(["mock", "mcp", "production", "live"])("still refuses real Swiggy and every other address (mode: %s)", (mode) => {
    for (const bad of ["https://mcp.swiggy.com", "https://mcp.swiggy.com/im", "https://www.swiggy.com", "https://localhost:4010", "http://localhost:4011", "http://localhost.evil.example:4010", "http://127.0.0.1:4010", "https://evil.example"]) {
      inProduction(mode, bad);
      expect(mcpBaseUrl, bad).toThrow();
      expect(isConfigured()).toBe(false);
    }
  });
  it("does not let mock mode reach staging", () => {
    inProduction("mock", "https://mcp-staging.swiggy.com");
    expect(mcpBaseUrl).toThrow();
  });
});

describe("2. sign-in on a public website", () => {
  withMock();
  const visit = (path: string) => new NextRequest(PUBLIC + path, { headers: { host: new URL(PUBLIC).host } });
  const service = { params: Promise.resolve({ service: "instamart" }) };

  it("never sends the browser to localhost", async () => {
    vi.stubEnv("APP_BASE_URL", PUBLIC);
    const first = await connect(visit("/api/swiggy/instamart/connect?returnTo=/recipes/r/instamart"), service);
    const next = new URL(first.headers.get("location")!);
    expect(next.origin + next.pathname).toBe(`${PUBLIC}/api/swiggy/callback`);
    const second = await callback(visit(next.pathname + next.search));
    expect(second.headers.get("location")).toBe(`${PUBLIC}/recipes/r/instamart`);
    expect((await getAddresses()).addresses).toHaveLength(2);
  });

  it("refuses a sign-in reply that points anywhere else", async () => {
    const server = createServer((_, res) => res.writeHead(302, { Location: "https://evil.example/api/swiggy/callback?code=x" }).end());
    await new Promise<void>((ok) => server.listen(0, "localhost", ok));
    await expect(signInAddress(new URL(`http://localhost:${(server.address() as AddressInfo).port}/auth/authorize`))).rejects.toThrow(/unexpected/);
    server.close();
  });

  it("leaves MCP mode alone: the user signs in on Swiggy's own page", async () => {
    vi.stubEnv("SWIGGY_MODE", "mcp");
    const fetched = vi.spyOn(globalThis, "fetch");
    const url = new URL("https://mcp-staging.swiggy.com/auth/authorize?state=s");
    expect(await signInAddress(url)).toBe(url);
    expect(fetched).not.toHaveBeenCalled();
    fetched.mockRestore();
  });
});

describe("3. start:demo settings", () => {
  it("uses Render's port and address", () => {
    const s = demoSettings({ PORT: "10000", RENDER_EXTERNAL_URL: PUBLIC });
    expect(s.port).toBe(10000);
    expect(s.env).toMatchObject({ NODE_ENV: "production", APP_BASE_URL: PUBLIC });
  });
  it("prefers a custom domain, and works on a laptop with nothing set", () => {
    expect(demoSettings({ RENDER_EXTERNAL_URL: PUBLIC, APP_BASE_URL: "https://my.example" }).env.APP_BASE_URL).toBe("https://my.example");
    expect(demoSettings({})).toMatchObject({ port: 3000, env: { APP_BASE_URL: "http://localhost:3000" } });
  });
  it("is always mock mode, whatever the environment says", () => {
    const { env } = demoSettings({ SWIGGY_MODE: "mcp", SWIGGY_MCP_BASE_URL: "https://mcp.swiggy.com", RENDER_EXTERNAL_URL: PUBLIC });
    for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
    expect(swiggyMode()).toBe("mock");
    expect(mcpBaseUrl()).toBe("http://localhost:4010");
    expect(isConfigured()).toBe(true);
  });
  it("makes a new session secret on every start and ignores a stored one", () => {
    const [a, b] = [1, 2].map(() => demoSettings({ SWIGGY_SESSION_SECRET: "stored" }).env.SWIGGY_SESSION_SECRET);
    expect(a).toHaveLength(64);
    expect(a).not.toBe(b);
  });
  it("rejects an unusable port", () => {
    for (const PORT of ["abc", "0", "70000", "4010"]) expect(() => demoSettings({ PORT }), PORT).toThrow(/PORT/);
  });
  it("keeps the mock server on localhost", async () => {
    const listen = vi.spyOn((await import("node:net")).Server.prototype, "listen");
    const mock = createMock();
    await mock.listen();
    expect(listen.mock.calls[0][1]).toBe("localhost");
    listen.mockRestore();
    await mock.close();
  });
});

describe("4. every visitor has their own cart", () => {
  const ctx = withMock(createDemoCatalog(PRODUCTS, INSTAMART_TERMS));
  /** Swaps the browser cookies, like moving to another person's computer. */
  const use = (cookies: Map<string, string>) => { jar.clear(); cookies.forEach((v, k) => jar.set(k, v)); };
  const newVisitor = async () => { jar.clear(); await signIn(); return new Map(jar); };
  const add = async (query: string) => {
    const [{ spinId, skuId }] = (await searchProducts(query, "demo-hostel")).variants;
    return addToCart({ addressId: "demo-hostel", items: [{ spinId, skuId, quantity: 1 }] });
  };
  const names = async () => (await getCart()).items.map((i) => i.name);

  it("keeps two visitors apart when adding and when emptying", async () => {
    const a = await newVisitor();
    const b = await newVisitor();
    use(a);
    await add("paneer");
    use(b);
    expect(await names()).toEqual([]);
    await add("basmati rice");
    expect(await names()).toEqual(["Basmati Rice"]);
    use(a);
    expect(await names()).toEqual(["Fresh Malai Paneer"]);
    use(b);
    await clearCart();
    use(a);
    expect(await names()).toEqual(["Fresh Malai Paneer"]);
  });

  it("keeps a visitor's cart when their sign-in is renewed", async () => {
    await newVisitor();
    await add("paneer");
    ctx.mock.state.validTokens.clear();
    expect(await names()).toEqual(["Fresh Malai Paneer"]);
    expect(ctx.mock.state.refreshes).toBe(1);
  });

  it("does not accept a made-up token for someone else's cart", async () => {
    await newVisitor();
    const res = await fetch(`${process.env.SWIGGY_MCP_BASE_URL}/im`, { method: "POST", headers: { Authorization: `Bearer access.${ctx.mock.state.lastVisitor}.guess` }, body: "{}" });
    expect(res.status).toBe(401);
  });

  it("survives a broken request", async () => {
    await expect(fetch(`${process.env.SWIGGY_MCP_BASE_URL}/auth/register`, { method: "POST", body: "not json" })).rejects.toThrow();
    await newVisitor();
    expect(await names()).toEqual([]);
  });
});
