import { z } from "zod";
import { readBody, respond } from "@/lib/swiggy/http";
import { addToCart, clearCart, getCart, setCartQuantity } from "@/lib/swiggy/instamart";

const id = z.string().min(1).max(200);
const addInput = z.object({
  addressId: id,
  items: z.array(z.object({ spinId: id, skuId: id, quantity: z.number().int().min(1).max(20), name: z.string().max(200).optional() })).min(1).max(40),
  replaceOtherAddress: z.boolean().optional(),
});
const setInput = z.object({ addressId: id, spinId: id, quantity: z.number().int().min(0).max(20) });

export async function GET(request: Request) {
  return respond(request, getCart);
}
export async function POST(request: Request) {
  return respond(request, async () => addToCart(await readBody(request, addInput)));
}
export async function PATCH(request: Request) {
  return respond(request, async () => setCartQuantity(await readBody(request, setInput)));
}
export async function DELETE(request: Request) {
  return respond(request, clearCart);
}
