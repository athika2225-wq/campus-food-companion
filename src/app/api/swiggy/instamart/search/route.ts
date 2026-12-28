import type { NextRequest } from "next/server";
import { z } from "zod";
import { respond } from "@/lib/swiggy/http";
import { searchProducts } from "@/lib/swiggy/instamart";

const input = z.object({ q: z.string().trim().min(2).max(80), addressId: z.string().min(1).max(200) });

export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams);
  return respond(request, async () => {
    const { q, addressId } = input.parse(params);
    return searchProducts(q, addressId);
  });
}
