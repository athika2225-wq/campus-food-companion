import { cookies } from "next/headers";
import { isConfigured, swiggyMode } from "@/lib/swiggy/config";
import { readSession } from "@/lib/swiggy/session";
import type { SwiggyStatus } from "@/lib/swiggy/types";

export async function GET() {
  await cookies(); // request-time only
  const configured = isConfigured();
  const status: SwiggyStatus = { mode: swiggyMode(), configured, instamart: { connected: configured && (await readSession("instamart")) !== null } };
  return Response.json(status, { headers: { "Cache-Control": "private, no-store" } });
}
