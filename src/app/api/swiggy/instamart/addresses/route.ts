import { respond } from "@/lib/swiggy/http";
import { getAddresses } from "@/lib/swiggy/instamart";

export async function GET(request: Request) {
  return respond(request, getAddresses);
}
