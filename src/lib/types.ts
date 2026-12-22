// Core domain models for Campus Food Companion.
// Every value seeded from src/data is DEMONSTRATION DATA — not live Swiggy data.

export type Diet = "veg" | "egg" | "nonveg";

export type DishCategory = "dal" | "paneer" | "egg" | "chicken" | "sabzi" | "bowls" | "sides";

export interface Partner {
  id: string;
  name: string;
  cook: string;
  area: string;
  rating: number;
  ratingCount: number;
  since: string;
  speciality: string;
  kitchenType: "Home kitchen" | "Campus canteen" | "Tiffin service";
  hygieneScore: number; // out of 5 (demo audit)
  verified: boolean;
  image: string;
}

export interface Dish {
  id: string;
  name: string;
  partnerId: string;
  category: DishCategory;
  diet: Diet;
  price: number;
  portion: string; // e.g. "250 ml bowl"
  protein: number; // grams per portion
  calories: number;
  prepMins: number;
  rating: number;
  ratingCount: number;
  image: string;
  description: string;
  tags: string[];
  pairsWith: string; // "Complete your mess meal" hint
  available: boolean;
  stock: number; // portions left today
}

export interface PickupPoint {
  id: string;
  name: string;
  landmark: string;
  hostels: string[];
  walkMins: number;
  hours: string;
}

export interface PickupSlot {
  id: string;
  label: string; // "1:00 – 1:30 PM"
  meal: "Lunch" | "Snacks" | "Dinner";
  startMinutes: number; // minutes from midnight
  day: "Today" | "Tomorrow";
}

export type OrderStatus = "placed" | "confirmed" | "preparing" | "ready" | "collected" | "rejected";

export interface OrderItem {
  dishId: string;
  name: string;
  price: number;
  qty: number;
  partnerId: string;
  image: string;
  diet: Diet;
}

export interface Order {
  id: string;
  code: string; // 4-digit pickup code
  items: OrderItem[];
  bill: Bill;
  pickupPointId: string;
  slot: PickupSlot;
  status: OrderStatus;
  history: { status: OrderStatus; at: number }[];
  createdAt: number;
  studentName: string;
  hostel: string;
  source: "student" | "seed";
  note?: string;
}

export interface Bill {
  itemTotal: number;
  packaging: number;
  platformFee: number;
  deliveryFee: number; // always 0 — grouped campus pickup
  deliverySaved: number;
  discount: number;
  total: number;
  itemCount: number;
}

export interface CartLine {
  dishId: string;
  qty: number;
}

// ---------- CookSmart ----------

export type BudgetBand = "30-50" | "50-75" | "75-100" | "100-150";
export type Goal = "high-protein" | "balanced" | "healthy" | "filling";
export type Equipment = "gas" | "induction" | "microwave" | "kettle" | "none";
export type TimeOption = 2 | 10 | 30;
export type PrepMode = "ready-to-eat" | "ready-to-cook" | "scratch" | "any";

export interface Preferences {
  budget: BudgetBand;
  diet: Diet;
  goal: Goal;
  equipment: Equipment[];
  time: TimeOption;
  mode: PrepMode;
}

export type Unit = "g" | "ml" | "pc";

export interface GroceryProduct {
  id: string;
  name: string;
  brand: string;
  packSize: number;
  unit: Unit;
  packLabel: string;
  price: number;
  mrp: number;
  image: string;
  category: "Dairy" | "Produce" | "Staples" | "Protein" | "Pantry" | "Bakery" | "Snacks";
  alternatives: string[]; // other product ids
  etaMins: number;
}

export interface RecipeIngredient {
  productId: string;
  qty: number; // in product unit
  note?: string; // "chopped", "soaked"
}

export interface Recipe {
  id: string;
  name: string;
  image: string;
  description: string;
  diet: Diet;
  goals: Goal[];
  equipment: Equipment[]; // any ONE of these is enough; [] = no equipment
  time: number; // minutes
  mode: Exclude<PrepMode, "any">;
  difficulty: "Very easy" | "Easy" | "Medium";
  nutrition: { protein: number; calories: number; carbs: number; fat: number; fibre: number };
  ingredients: RecipeIngredient[];
  steps: string[];
  cheaperAltId?: string;
  substitutions?: { from: string; to: string; why: string }[];
  tags: string[];
}

export interface GroceryCartLine {
  productId: string;
  qty: number; // number of packs
  recipeId?: string;
}
