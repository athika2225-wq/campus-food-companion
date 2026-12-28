import "server-only";
import { z } from "zod";
import { isConfigured } from "./config";
import { SwiggyError } from "./errors";

const noStore = { "Cache-Control": "private, no-store" };

/** Blocks other websites from changing the user's cart through their browser. */
function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host || !URL.canParse(origin) || new URL(origin).host !== host) {
    throw new SwiggyError("forbidden", "This request did not come from the app.");
  }
}

export async function respond(request: Request, run: () => Promise<unknown>): Promise<Response> {
  try {
    if (request.method !== "GET") assertSameOrigin(request);
    if (!isConfigured()) throw new SwiggyError("not_configured", "Live Swiggy access is not set up on this server.");
    return Response.json(await run(), { headers: noStore });
  } catch (e) {
    let error: SwiggyError;
    if (e instanceof SwiggyError) error = e;
    else if (e instanceof z.ZodError) error = new SwiggyError("bad_request", "The request was not valid.");
    else {
      console.error("[swiggy] unexpected error:", e instanceof Error ? e.name + ": " + e.message : "unknown");
      error = new SwiggyError("unavailable", "Something went wrong while talking to Swiggy. Please try again.");
    }
    return Response.json({ error: { code: error.code, message: error.message, retryAfterSec: error.retryAfterSec } }, { status: error.status, headers: noStore });
  }
}

export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.output<T>> {
  return schema.parse(await request.json().catch(() => null));
}
