import type { GroceryProduct } from "@/lib/types";

// DEMONSTRATION DATA — Instamart-style catalogue with illustrative pack sizes & prices.
// Brands are fictional.

const p = (x: GroceryProduct) => x;
const img = (k: string) => `/images/food/${k}.jpg`;

export const PRODUCTS: GroceryProduct[] = [
  // Protein
  p({ id: "paneer-200", name: "Fresh Malai Paneer", brand: "DairyDay", packSize: 200, unit: "g", packLabel: "200 g", price: 90, mrp: 100, image: img("g-paneer"), category: "Protein", alternatives: ["paneer-500", "tofu-200"], etaMins: 12 }),
  p({ id: "paneer-500", name: "Fresh Malai Paneer (Value)", brand: "DairyDay", packSize: 500, unit: "g", packLabel: "500 g", price: 210, mrp: 240, image: img("g-paneer"), category: "Protein", alternatives: ["paneer-200"], etaMins: 12 }),
  p({ id: "tofu-200", name: "Firm Tofu", brand: "SoyaFresh", packSize: 200, unit: "g", packLabel: "200 g", price: 85, mrp: 95, image: img("tofu"), category: "Protein", alternatives: ["paneer-200", "soya-200"], etaMins: 15 }),
  p({ id: "chana-boiled", name: "Ready-to-eat Boiled Chana", brand: "QuickPulse", packSize: 200, unit: "g", packLabel: "200 g", price: 45, mrp: 50, image: img("chickpea-salad"), category: "Protein", alternatives: ["chana-dry-500"], etaMins: 12 }),
  p({ id: "chana-dry-500", name: "Kabuli Chana (dry)", brand: "Daily Staples", packSize: 500, unit: "g", packLabel: "500 g", price: 85, mrp: 99, image: img("chole"), category: "Staples", alternatives: ["chana-boiled"], etaMins: 12 }),
  p({ id: "soya-200", name: "Soya Chunks", brand: "NutriSoy", packSize: 200, unit: "g", packLabel: "200 g", price: 45, mrp: 52, image: img("soya-curry"), category: "Protein", alternatives: ["tofu-200"], etaMins: 12 }),
  p({ id: "eggs-6", name: "Farm Eggs", brand: "HenHouse", packSize: 6, unit: "pc", packLabel: "6 pcs", price: 48, mrp: 54, image: img("g-eggs"), category: "Protein", alternatives: ["eggs-12"], etaMins: 10 }),
  p({ id: "eggs-12", name: "Farm Eggs (Tray)", brand: "HenHouse", packSize: 12, unit: "pc", packLabel: "12 pcs", price: 90, mrp: 104, image: img("g-eggs"), category: "Protein", alternatives: ["eggs-6"], etaMins: 10 }),
  p({ id: "chicken-450", name: "Chicken Breast Boneless", brand: "FreshCut", packSize: 450, unit: "g", packLabel: "450 g", price: 189, mrp: 219, image: "" /* no licensed photo — styled fallback */, category: "Protein", alternatives: ["eggs-12"], etaMins: 18 }),
  p({ id: "sprouts-200", name: "Moong Sprouts", brand: "GreenBasket", packSize: 200, unit: "g", packLabel: "200 g", price: 30, mrp: 35, image: img("sprouts-bowl"), category: "Produce", alternatives: ["moong-500"], etaMins: 10 }),
  p({ id: "pb-340", name: "Peanut Butter Crunchy", brand: "NuttyCo", packSize: 340, unit: "g", packLabel: "340 g", price: 160, mrp: 199, image: img("pb-toast"), category: "Pantry", alternatives: ["peanuts-500"], etaMins: 10 }),
  p({ id: "peanuts-500", name: "Raw Peanuts", brand: "Daily Staples", packSize: 500, unit: "g", packLabel: "500 g", price: 80, mrp: 95, image: img("g-peanuts"), category: "Staples", alternatives: [], etaMins: 10 }),
  // Dairy
  p({ id: "curd-400", name: "Fresh Dahi", brand: "DairyDay", packSize: 400, unit: "g", packLabel: "400 g cup", price: 40, mrp: 45, image: img("g-curd"), category: "Dairy", alternatives: [], etaMins: 10 }),
  p({ id: "milk-500", name: "Toned Milk", brand: "DairyDay", packSize: 500, unit: "ml", packLabel: "500 ml", price: 28, mrp: 28, image: img("g-milk"), category: "Dairy", alternatives: [], etaMins: 10 }),
  p({ id: "cheese-10", name: "Cheese Slices", brand: "DairyDay", packSize: 10, unit: "pc", packLabel: "10 slices", price: 140, mrp: 160, image: "" /* no licensed photo — styled fallback */, category: "Dairy", alternatives: [], etaMins: 10 }),
  // Produce
  p({ id: "onion-1kg", name: "Onion", brand: "GreenBasket", packSize: 1000, unit: "g", packLabel: "1 kg", price: 40, mrp: 48, image: img("g-onion"), category: "Produce", alternatives: ["onion-500"], etaMins: 10 }),
  p({ id: "onion-500", name: "Onion", brand: "GreenBasket", packSize: 500, unit: "g", packLabel: "500 g", price: 22, mrp: 26, image: img("g-onion"), category: "Produce", alternatives: ["onion-1kg"], etaMins: 10 }),
  p({ id: "tomato-500", name: "Tomato (Hybrid)", brand: "GreenBasket", packSize: 500, unit: "g", packLabel: "500 g", price: 25, mrp: 30, image: img("g-tomato"), category: "Produce", alternatives: [], etaMins: 10 }),
  p({ id: "potato-1kg", name: "Potato", brand: "GreenBasket", packSize: 1000, unit: "g", packLabel: "1 kg", price: 35, mrp: 40, image: img("g-potato"), category: "Produce", alternatives: [], etaMins: 10 }),
  p({ id: "capsicum-250", name: "Green Capsicum", brand: "GreenBasket", packSize: 250, unit: "g", packLabel: "250 g", price: 30, mrp: 36, image: img("g-capsicum"), category: "Produce", alternatives: [], etaMins: 10 }),
  p({ id: "cucumber-500", name: "Cucumber", brand: "GreenBasket", packSize: 500, unit: "g", packLabel: "500 g", price: 30, mrp: 35, image: img("g-cucumber"), category: "Produce", alternatives: [], etaMins: 10 }),
  p({ id: "spinach-250", name: "Palak (Spinach)", brand: "GreenBasket", packSize: 250, unit: "g", packLabel: "250 g bunch", price: 25, mrp: 30, image: img("g-spinach"), category: "Produce", alternatives: [], etaMins: 10 }),
  p({ id: "lemon-4", name: "Lemon", brand: "GreenBasket", packSize: 4, unit: "pc", packLabel: "4 pcs", price: 20, mrp: 24, image: img("g-lemon"), category: "Produce", alternatives: [], etaMins: 10 }),
  p({ id: "banana-6", name: "Robusta Banana", brand: "GreenBasket", packSize: 6, unit: "pc", packLabel: "6 pcs", price: 42, mrp: 48, image: img("g-banana"), category: "Produce", alternatives: [], etaMins: 10 }),
  p({ id: "coriander-100", name: "Coriander & Green Chilli Combo", brand: "GreenBasket", packSize: 100, unit: "g", packLabel: "100 g", price: 15, mrp: 20, image: img("g-coriander"), category: "Produce", alternatives: [], etaMins: 10 }),
  // Staples
  p({ id: "oats-500", name: "Rolled Oats", brand: "MorningGrain", packSize: 500, unit: "g", packLabel: "500 g", price: 99, mrp: 120, image: img("g-oats"), category: "Staples", alternatives: ["poha-500"], etaMins: 10 }),
  p({ id: "besan-500", name: "Besan (Gram Flour)", brand: "Daily Staples", packSize: 500, unit: "g", packLabel: "500 g", price: 60, mrp: 70, image: img("g-besan"), category: "Staples", alternatives: [], etaMins: 10 }),
  p({ id: "poha-500", name: "Thick Poha", brand: "Daily Staples", packSize: 500, unit: "g", packLabel: "500 g", price: 45, mrp: 55, image: img("poha"), category: "Staples", alternatives: ["rava-500"], etaMins: 10 }),
  p({ id: "rava-500", name: "Bombay Rava (Sooji)", brand: "Daily Staples", packSize: 500, unit: "g", packLabel: "500 g", price: 38, mrp: 45, image: img("g-rava"), category: "Staples", alternatives: ["poha-500"], etaMins: 10 }),
  p({ id: "rice-1kg", name: "Sona Masoori Rice", brand: "Daily Staples", packSize: 1000, unit: "g", packLabel: "1 kg", price: 80, mrp: 95, image: img("g-rice"), category: "Staples", alternatives: [], etaMins: 10 }),
  p({ id: "moong-500", name: "Yellow Moong Dal", brand: "Daily Staples", packSize: 500, unit: "g", packLabel: "500 g", price: 75, mrp: 89, image: img("g-moong"), category: "Staples", alternatives: [], etaMins: 10 }),
  p({ id: "noodles-4", name: "Atta Masala Noodles", brand: "SnackBox", packSize: 4, unit: "pc", packLabel: "4 x 70 g", price: 56, mrp: 60, image: img("masala-noodles"), category: "Snacks", alternatives: [], etaMins: 10 }),
  p({ id: "makhana-100", name: "Roasted Makhana", brand: "SnackBox", packSize: 100, unit: "g", packLabel: "100 g", price: 120, mrp: 150, image: "" /* no licensed photo — styled fallback */, category: "Snacks", alternatives: ["peanuts-500"], etaMins: 10 }),
  p({ id: "wraps-6", name: "Whole Wheat Wraps", brand: "BakeHouse", packSize: 6, unit: "pc", packLabel: "6 pcs", price: 90, mrp: 110, image: img("g-bread"), category: "Bakery", alternatives: ["bread-16"], etaMins: 12 }),
  p({ id: "bread-16", name: "Brown Bread", brand: "BakeHouse", packSize: 16, unit: "pc", packLabel: "400 g (16 slices)", price: 45, mrp: 50, image: img("g-bread"), category: "Bakery", alternatives: [], etaMins: 10 }),
  // Pantry
  p({ id: "masala-100", name: "Everyday Masala Kit (haldi, mirch, chaat, garam)", brand: "SpiceRoute", packSize: 100, unit: "g", packLabel: "4 x 25 g", price: 45, mrp: 60, image: img("g-masala"), category: "Pantry", alternatives: [], etaMins: 10 }),
  p({ id: "oil-1l", name: "Sunflower Oil", brand: "GoldenDrop", packSize: 1000, unit: "ml", packLabel: "1 L", price: 170, mrp: 195, image: "" /* no licensed photo — styled fallback */, category: "Pantry", alternatives: ["oil-200"], etaMins: 10 }),
  p({ id: "oil-200", name: "Sunflower Oil (Mini)", brand: "GoldenDrop", packSize: 200, unit: "ml", packLabel: "200 ml", price: 42, mrp: 48, image: "" /* no licensed photo — styled fallback */, category: "Pantry", alternatives: ["oil-1l"], etaMins: 10 }),
];

export const PRODUCT_MAP: Record<string, GroceryProduct> = Object.fromEntries(PRODUCTS.map((x) => [x.id, x]));
