import { beforeEach, vi } from "vitest";

export const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n) } : undefined),
    has: (n: string) => jar.has(n),
    set: (n: string, v: string, o: { maxAge: number; httpOnly: boolean }) => {
      if (!o.httpOnly) throw new Error("Swiggy cookies must be httpOnly");
      if (o.maxAge === 0) jar.delete(n);
      else jar.set(n, v);
    },
  }),
}));

beforeEach(() => {
  jar.clear();
  vi.stubEnv("SWIGGY_SESSION_SECRET", "test-secret-test-secret-test-secret-1234");
  vi.stubEnv("SWIGGY_MODE", "mock");
  vi.stubEnv("APP_BASE_URL", "http://localhost:3000");
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
