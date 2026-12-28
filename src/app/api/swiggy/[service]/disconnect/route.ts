import type { NextRequest } from "next/server";
import { parseService } from "@/lib/swiggy/config";
import { respond } from "@/lib/swiggy/http";
import { endSession } from "@/lib/swiggy/oauth";

export async function POST(request: NextRequest, ctx: RouteContext<"/api/swiggy/[service]/disconnect">) {
  return respond(request, async () => {
    await endSession(parseService((await ctx.params).service));
    return { connected: false };
  });
}
