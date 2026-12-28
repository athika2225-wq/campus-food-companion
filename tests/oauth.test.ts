import { expect, it, vi } from "vitest";
import { getCart } from "@/lib/swiggy/instamart";
import { beginLogin, endSession, finishLogin } from "@/lib/swiggy/oauth";
import { readSession } from "@/lib/swiggy/session";
import { approve, signIn, withMock } from "./helpers";
import { jar } from "./setup";

const ctx = withMock();

it("signs in with PKCE and never stores a readable token", async () => {
  const url = await beginLogin("instamart", "/recipes/r/instamart");
  expect(url.searchParams.get("code_challenge_method")).toBe("S256");
  expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:3000/api/swiggy/callback");
  expect(await finishLogin(await approve(url))).toEqual({ returnTo: "/recipes/r/instamart" });
  const token = [...ctx.mock.state.validTokens][0];
  expect((await readSession("instamart"))?.accessToken).toBe(token);
  expect([...jar.values()].join()).not.toContain(token);
});

it("rejects a wrong state, a cancelled login and a replayed callback", async () => {
  const forged = await approve(await beginLogin("instamart", "/x"));
  forged.set("state", "forged");
  expect((await finishLogin(forged)).error).toBe("failed");

  const cancelled = await approve(await beginLogin("instamart", "/x"));
  cancelled.delete("code");
  cancelled.set("error", "access_denied");
  expect((await finishLogin(cancelled)).error).toBe("cancelled");

  const good = await approve(await beginLogin("instamart", "/x"));
  expect((await finishLogin(good)).error).toBeUndefined();
  expect((await finishLogin(good)).error).toBe("expired");
});

it("refreshes a token that is close to expiring", async () => {
  ctx.mock.state.expiresIn = 600;
  await signIn();
  await getCart();
  expect(ctx.mock.state.refreshes).toBe(1);
});

it("refreshes once after a 401 and carries on", async () => {
  await signIn();
  ctx.mock.state.validTokens.clear();
  expect((await getCart()).items).toEqual([]);
  expect(ctx.mock.state.refreshes).toBe(1);
});

it("asks for a new sign-in and forgets the session when the refresh is rejected", async () => {
  await signIn();
  ctx.mock.state.validTokens.clear();
  ctx.mock.state.refreshTokens.clear();
  await expect(getCart()).rejects.toMatchObject({ code: "auth_required" });
  expect(await readSession("instamart")).toBeNull();
});

it("keeps the session when Swiggy's sign-in server is only temporarily down", async () => {
  await signIn();
  ctx.mock.state.validTokens.clear();
  const real = globalThis.fetch;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (u, i) => (String(u).endsWith("/auth/token") ? new Response("oops", { status: 503 }) : real(u, i)));
  await expect(getCart()).rejects.toMatchObject({ code: "unavailable" });
  vi.mocked(globalThis.fetch).mockRestore();
  expect(await readSession("instamart")).not.toBeNull();
});

it("disconnects", async () => {
  await signIn();
  await endSession("instamart");
  await expect(getCart()).rejects.toMatchObject({ code: "auth_required" });
});
