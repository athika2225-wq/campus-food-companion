import type { NextRequest } from "next/server";
import { parseService } from "@/lib/swiggy/config";
import { respond } from "@/lib/swiggy/http";
import { listLiveTools } from "@/lib/swiggy/mcp";

/** Diagnostic: the tools and input schemas Swiggy actually offers the signed-in user. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/swiggy/[service]/tools">) {
  return respond(request, async () => ({ tools: await listLiveTools(parseService((await ctx.params).service)) }));
}
