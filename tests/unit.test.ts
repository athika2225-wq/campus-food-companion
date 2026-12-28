import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { describe, expect, it, vi } from "vitest";
import { INSTAMART_TERMS } from "@/data/instamart-terms";
import { RECIPES } from "@/data/recipes";
import { appBaseUrl, isConfigured, mcpBaseUrl } from "@/lib/swiggy/config";
import { seal, unseal } from "@/lib/swiggy/crypto";
import { respond } from "@/lib/swiggy/http";
import { ALLOWED_TOOLS, assertMatchesSchema, readToolData } from "@/lib/swiggy/mcp";
import { safeReturnTo } from "@/lib/swiggy/oauth";

describe("safety limits", () => {
  it("cannot call any tool that places an order or takes payment", () => {
    for (const mode of Object.values(ALLOWED_TOOLS)) for (const tools of Object.values(mode)) for (const t of tools) expect(t).not.toMatch(/checkout|order|payment|confirm/);
  });
  it("uses the mock on this computer unless MCP mode is asked for by its exact name", () => {
    vi.stubEnv("SWIGGY_MCP_BASE_URL", "");
    for (const mode of ["", "mock", "MCP", "production", "live"]) {
      vi.stubEnv("SWIGGY_MODE", mode);
      expect(mcpBaseUrl()).toBe("http://localhost:4010");
    }
    vi.stubEnv("SWIGGY_MODE", "mcp");
    expect(mcpBaseUrl()).toBe("https://mcp-staging.swiggy.com");
  });
  it("never connects to production or to an unknown server, in either mode", () => {
    for (const mode of ["mock", "mcp"]) {
      vi.stubEnv("SWIGGY_MODE", mode);
      for (const bad of ["https://mcp.swiggy.com", "https://www.swiggy.com", "http://mcp-staging.swiggy.com", "https://mcp-staging.swiggy.com.evil.example", "https://evil.example"]) {
        vi.stubEnv("SWIGGY_MCP_BASE_URL", bad);
        expect(mcpBaseUrl, `${mode} ${bad}`).toThrow();
        expect(isConfigured()).toBe(false);
      }
    }
    vi.stubEnv("SWIGGY_MCP_BASE_URL", "http://localhost:9");
    for (const env of ["development", "production"]) {
      vi.stubEnv("NODE_ENV", env);
      expect(mcpBaseUrl, `mcp mode, localhost, ${env}`).toThrow();
    }
  });
  it("needs an explicit https address in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_BASE_URL", "");
    expect(appBaseUrl).toThrow();
    vi.stubEnv("APP_BASE_URL", "http://example.com");
    expect(appBaseUrl).toThrow();
  });
  it("needs a secret in MCP mode, where real tokens are stored", () => {
    vi.stubEnv("SWIGGY_MODE", "mcp");
    vi.stubEnv("SWIGGY_MCP_BASE_URL", "");
    expect(isConfigured()).toBe(true);
    vi.stubEnv("SWIGGY_SESSION_SECRET", "short");
    expect(isConfigured()).toBe(false);
  });
  it("only returns to pages inside the app", () => {
    for (const bad of [null, "https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example"]) expect(safeReturnTo(bad)).toBe("/cooksmart");
    expect(safeReturnTo("/recipes/x/instamart")).toBe("/recipes/x/instamart");
  });
  it("rejects cart changes sent from another website", async () => {
    const send = (origin?: string) => respond(new Request("http://localhost:3000/x", { method: "POST", headers: { host: "localhost:3000", ...(origin && { origin }) } }), async () => ({ ok: true }));
    expect((await send("https://evil.example")).status).toBe(403);
    expect((await send()).status).toBe(403);
    expect((await send("http://localhost:3000")).status).toBe(200);
  });
});

describe("encrypted cookies", () => {
  it("round-trips, hides the token, and rejects tampering or reuse under another name", () => {
    const sealed = seal({ accessToken: "secret-token" }, "a");
    expect(Buffer.from(sealed, "base64url").toString()).not.toContain("secret-token");
    expect(unseal(sealed, "a")).toEqual({ accessToken: "secret-token" });
    expect(unseal(sealed, "b")).toBeNull();
    expect(unseal(sealed.slice(0, -4) + "AAAA", "a")).toBeNull();
    vi.stubEnv("SWIGGY_SESSION_SECRET", "another-secret-another-secret-another-secret");
    expect(unseal(sealed, "a")).toBeNull();
  });
});

describe("tool results", () => {
  const prose = [{ type: "text" as const, text: "Found 2 things" }];
  it("reads structured content, wrapped or not, and the JSON fallback", () => {
    expect(readToolData({ content: prose, structuredContent: { items: [] } })).toEqual({ items: [] });
    expect(readToolData({ content: prose, structuredContent: { success: true, data: { items: [] } } })).toEqual({ items: [] });
    expect(readToolData({ content: [{ type: "text", text: '{"success":true,"data":{"a":1}}' }] })).toEqual({ a: 1 });
  });
  it("surfaces Swiggy's own message on failure", () => {
    expect(() => readToolData({ content: prose, isError: true, structuredContent: { success: false, error: { message: "Out of stock" } } })).toThrow("Out of stock");
    expect(() => readToolData({ content: prose, structuredContent: { success: false, error: { message: "Closed" } } })).toThrow("Closed");
    expect(() => readToolData({ content: prose })).toThrow(/could not read/);
  });
  it("refuses to call a tool whose live schema has changed", () => {
    const tool = { name: "t", inputSchema: { type: "object", properties: { q: {}, id: {} }, required: ["q"] } } as Tool;
    expect(() => assertMatchesSchema(tool, "t", { q: 1 })).not.toThrow();
    expect(() => assertMatchesSchema(tool, "t", { q: 1, extra: 1 })).toThrow(/changed/);
    expect(() => assertMatchesSchema(tool, "t", { id: 1 })).toThrow(/changed/);
    expect(() => assertMatchesSchema(undefined, "t", {})).toThrow(/does not offer/);
  });
});

it("has Instamart search words for every recipe ingredient", () => {
  for (const r of RECIPES) for (const i of r.ingredients) expect(INSTAMART_TERMS[i.productId]?.query, `${r.id}: ${i.productId}`).toBeTruthy();
});
