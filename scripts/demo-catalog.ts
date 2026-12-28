import type { SearchTerms } from "@/data/instamart-terms";
import type { GroceryProduct } from "@/lib/types";

// SIMULATED DATA. Turns the app's fictional groceries into the shapes Swiggy documents for
// search_products and get_cart, so `npm run demo` can show a realistic journey without Swiggy.

type Item = Pick<GroceryProduct, "id" | "name" | "brand" | "packLabel" | "price" | "mrp" | "image" | "etaMins">;

const extra = (id: string, name: string, brand: string, packLabel: string, price: number, mrp: number): Item => ({ id, name, brand, packLabel, price, mrp, image: "", etaMins: 12 });

/** Swaps the recipe page suggests that are not in src/data/grocery.ts. */
const EXTRAS: Item[] = [
  extra("x-moong-whole", "Whole Green Moong", "Daily Staples", "500 g", 78, 92),
  extra("x-peanuts-roasted", "Roasted Peanuts", "SnackBox", "200 g", 55, 65),
  extra("x-greek-yogurt", "Greek Yogurt", "DairyDay", "400 g", 120, 140),
  extra("x-cheese-cubes", "Cheese Cubes", "DairyDay", "200 g", 130, 145),
  extra("x-tomato-puree", "Tomato Puree", "SpiceRoute", "200 g", 30, 35),
  extra("x-methi", "Methi Leaves", "GreenBasket", "250 g bunch", 28, 34),
  extra("x-lemon-juice", "Lemon Juice", "GreenBasket", "250 ml", 65, 75),
  extra("x-basmati", "Basmati Rice", "Daily Staples", "1 kg", 140, 165),
  extra("x-masoor", "Masoor Dal", "Daily Staples", "500 g", 62, 74),
  extra("x-chilli-powder", "Red Chilli Powder", "SpiceRoute", "100 g", 42, 50),
  extra("x-mustard-oil", "Mustard Oil", "GoldenDrop", "1 L", 180, 205),
];

const MAX_QUANTITY = 10;
const FEES = { handling: 4, delivery: 30, freeDeliveryAbove: 199 }; // same as the demo grocery basket
const PREFIX = "demo-spin-";

const words = (s: string) => s.toLowerCase().match(/[a-z]+/g) ?? [];
const stem = (w: string) => (w.length > 3 ? w.replace(/(oes|s)$/, (end) => (end === "oes" ? "o" : "")) : w);
const rupees = (n: number) => `₹${n}`;

export type DemoCatalog = ReturnType<typeof createDemoCatalog>;

export function createDemoCatalog(groceries: GroceryProduct[], terms: Record<string, SearchTerms>) {
  const items: Item[] = [...groceries, ...EXTRAS];
  const byId = new Map(items.map((i) => [i.id, i]));
  const find = (spinId: string) => byId.get(spinId.replace(PREFIX, ""));

  return {
    addresses: [
      { id: "demo-hostel", addressLine: "Demo address: Room 214, Hostel Block A, Campus", phoneNumber: "", addressCategory: "Hostel" },
      { id: "demo-library", addressLine: "Demo address: Central Library, Main Gate, Campus", phoneNumber: "", addressCategory: "Library" },
    ],

    /** The recipe's own search words first, then a plain match on product names. No match means no results. */
    search(query: string) {
      const q = query.trim().toLowerCase();
      const wanted = words(q).map(stem);
      let hits = items.filter((i) => terms[i.id]?.query === q);
      if (!hits.length && wanted.length) hits = items.filter((i) => wanted.every((w) => words(i.name).some((n) => n.startsWith(w))));
      return hits.map((i) => ({
        displayName: i.name, brand: i.brand, inStock: true, isAvail: true, productId: i.id, parentProductId: i.id,
        variations: [{
          spinId: PREFIX + i.id, skuId: `demo-sku-${i.id}`, quantityDescription: i.packLabel, displayName: i.name, brandName: i.brand,
          price: { mrp: i.mrp, offerPrice: i.price }, isInStockAndAvailable: true, imageUrl: i.image || undefined,
          maxQuantity: MAX_QUANTITY, sla: { value: String(i.etaMins), unit: "mins" },
        }],
      }));
    },

    cartItem(spinId: string) {
      const i = find(spinId);
      return i && { productId: i.id, itemName: i.name, itemVariant: i.packLabel, isInStockAndAvailable: true, mrp: i.mrp, discountedFinalPrice: i.price, imageUrl: i.image || undefined, maxQuantity: MAX_QUANTITY };
    },

    bill(lines: { spinId: string; quantity: number }[]) {
      const total = lines.reduce((sum, l) => sum + (find(l.spinId)?.price ?? 0) * l.quantity, 0);
      const delivery = total === 0 || total >= FEES.freeDeliveryAbove ? 0 : FEES.delivery;
      const handling = total === 0 ? 0 : FEES.handling;
      return {
        lineItems: [
          { label: "Item total", value: rupees(total) },
          { label: "Delivery fee", value: delivery ? rupees(delivery) : "FREE" },
          { label: "Handling fee", value: rupees(handling) },
        ],
        toPay: { label: "To pay (simulated)", value: rupees(total + delivery + handling) },
      };
    },
  };
}
