import { afterEach, beforeEach, vi } from "vitest";
import { beginLogin, finishLogin } from "@/lib/swiggy/oauth";
import type { DemoCatalog } from "../scripts/demo-catalog";
import { createMock } from "./mock-swiggy";

/** Starts a fresh fake Swiggy for each test. */
export function withMock(catalog?: DemoCatalog) {
  const ctx = {} as { mock: ReturnType<typeof createMock> };
  beforeEach(async () => {
    ctx.mock = createMock(catalog);
    vi.stubEnv("SWIGGY_MCP_BASE_URL", await ctx.mock.listen());
  });
  afterEach(() => ctx.mock.close());
  return ctx;
}

export async function approve(authorizationUrl: URL): Promise<URLSearchParams> {
  const res = await fetch(authorizationUrl, { redirect: "manual" });
  return new URL(res.headers.get("location")!).searchParams;
}

export async function signIn() {
  return finishLogin(await approve(await beginLogin("instamart", "/recipes/r/instamart")));
}
