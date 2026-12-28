import { NextResponse, type NextRequest } from "next/server";
import { appBaseUrl, isConfigured, parseService } from "@/lib/swiggy/config";
import { beginLogin, safeReturnTo, signInAddress } from "@/lib/swiggy/oauth";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/swiggy/[service]/connect">) {
  const params = request.nextUrl.searchParams;
  const returnTo = safeReturnTo(params.get("returnTo"));
  const fail = (code: string) => {
    const back = new URL(returnTo, isConfigured() ? appBaseUrl() : request.nextUrl.origin);
    back.searchParams.set("swiggy_error", code);
    return NextResponse.redirect(back);
  };
  if (!isConfigured()) return fail("not_configured");

  // The login cookie must be set on the same host Swiggy returns to (localhost, not 127.0.0.1).
  const base = new URL(appBaseUrl());
  if (request.headers.get("host") !== base.host && !params.has("rehosted")) {
    const same = new URL(request.nextUrl.pathname, base);
    same.searchParams.set("returnTo", returnTo);
    same.searchParams.set("rehosted", "1");
    return NextResponse.redirect(same);
  }
  try {
    const service = parseService((await ctx.params).service);
    return NextResponse.redirect(await signInAddress(await beginLogin(service, returnTo)));
  } catch (e) {
    console.error("[swiggy] could not start sign-in:", (e as Error).name);
    return fail("failed");
  }
}
