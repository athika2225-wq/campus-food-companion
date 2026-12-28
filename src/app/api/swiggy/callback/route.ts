import { NextResponse, type NextRequest } from "next/server";
import { appBaseUrl, isConfigured } from "@/lib/swiggy/config";
import { finishLogin } from "@/lib/swiggy/oauth";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  if (!isConfigured()) return NextResponse.redirect(new URL("/cooksmart", request.nextUrl.origin));
  const { returnTo, error } = await finishLogin(params);
  const target = new URL(returnTo, appBaseUrl());
  if (error) target.searchParams.set("swiggy_error", error);
  return NextResponse.redirect(target);
}
