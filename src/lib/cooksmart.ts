// Deterministic CookSmart recommendation engine — no external AI calls.
import { PRODUCT_MAP } from "@/data/grocery";
import { RECIPE_MAP, RECIPES } from "@/data/recipes";
import type { BudgetBand, Diet, Equipment, Goal, GroceryProduct, Preferences, PrepMode, Recipe, Unit } from "./types";
import { round2 } from "./utils";

export const BUDGETS: { id: BudgetBand; label: string; min: number; max: number }[] = [
  { id: "30-50", label: "₹30 – 50", min: 30, max: 50 },
  { id: "50-75", label: "₹50 – 75", min: 50, max: 75 },
  { id: "75-100", label: "₹75 – 100", min: 75, max: 100 },
  { id: "100-150", label: "₹100 – 150", min: 100, max: 150 },
];
export const DIETS: { id: Diet; label: string; hint: string }[] = [
  { id: "veg", label: "Vegetarian", hint: "No meat, no egg" },
  { id: "egg", label: "Eggetarian", hint: "Veg + eggs" },
  { id: "nonveg", label: "Non-vegetarian", hint: "Everything" },
];
export const GOALS: { id: Goal; label: string; hint: string }[] = [
  { id: "high-protein", label: "High protein", hint: "Gym, muscle, satiety" },
  { id: "balanced", label: "Balanced", hint: "Protein + carbs + veggies" },
  { id: "healthy", label: "Healthy & light", hint: "Fibre-rich, lower fat" },
  { id: "filling", label: "Affordable & filling", hint: "Maximum fullness per ₹" },
];
export const EQUIPMENT: { id: Equipment; label: string }[] = [
  { id: "induction", label: "Induction" },
  { id: "gas", label: "Gas stove" },
  { id: "microwave", label: "Microwave" },
  { id: "kettle", label: "Electric kettle" },
  { id: "none", label: "No equipment" },
];
export const TIMES: { id: 2 | 10 | 30; label: string; hint: string }[] = [
  { id: 2, label: "2 min", hint: "Grab & go" },
  { id: 10, label: "10 min", hint: "Quick cook" },
  { id: 30, label: "20–30 min", hint: "Proper meal" },
];
export const MODES: { id: PrepMode; label: string; hint: string }[] = [
  { id: "ready-to-eat", label: "Ready-to-eat", hint: "Assemble, no heat" },
  { id: "ready-to-cook", label: "Ready-to-cook", hint: "Instant bases & mixes" },
  { id: "scratch", label: "Cook from scratch", hint: "Real cooking, best value" },
  { id: "any", label: "No preference", hint: "Show me everything" },
];

export const DEFAULT_PREFS: Preferences = {
  budget: "75-100", diet: "veg", goal: "high-protein", equipment: ["induction"], time: 10, mode: "any",
};

export const label = {
  goal: (g: Goal) => GOALS.find((x) => x.id === g)!.label,
  equipment: (e: Equipment) => EQUIPMENT.find((x) => x.id === e)!.label,
  mode: (m: PrepMode) => MODES.find((x) => x.id === m)!.label,
  budget: (b: BudgetBand) => BUDGETS.find((x) => x.id === b)!,
};

// ---------- Costing ----------
export interface CostLine {
  product: GroceryProduct;
  qty: number;
  unit: Unit;
  cost: number; // consumption cost (pro-rated)
  note?: string;
}

export function fmtQty(qty: number, unit: Unit) {
  if (unit === "pc") return `${qty} pc${qty > 1 ? "s" : ""}`;
  if (qty >= 1000) return `${qty / 1000} ${unit === "g" ? "kg" : "L"}`;
  return `${qty} ${unit}`;
}

export function recipeCostLines(recipe: Recipe): CostLine[] {
  return recipe.ingredients.map((ing) => {
    const product = PRODUCT_MAP[ing.productId];
    return {
      product, qty: ing.qty, unit: product.unit, note: ing.note,
      cost: round2((ing.qty * product.price) / product.packSize),
    };
  });
}

export function recipeCost(recipe: Recipe) {
  return Math.round(recipeCostLines(recipe).reduce((s, l) => s + l.cost, 0));
}

// ---------- Grocery basket (purchase vs consumption) ----------
export interface BasketLine extends CostLine {
  packs: number;
  purchaseCost: number;
  leftover: number;
}

export function groceryBasket(recipe: Recipe, productOverrides: Record<string, string> = {}): BasketLine[] {
  return recipe.ingredients.map((ing) => {
    const base = PRODUCT_MAP[ing.productId];
    const product = PRODUCT_MAP[productOverrides[ing.productId] ?? ing.productId] ?? base;
    const packs = Math.max(1, Math.ceil(ing.qty / product.packSize));
    return {
      product, qty: ing.qty, unit: product.unit, note: ing.note,
      cost: round2((ing.qty * product.price) / product.packSize),
      packs,
      purchaseCost: packs * product.price,
      leftover: packs * product.packSize - ing.qty,
    };
  });
}

export function servingsFromPacks(recipe: Recipe) {
  // how many times you could cook this recipe from the packs you buy (limited by the scarcest item)
  return Math.min(
    ...recipe.ingredients.map((ing) => {
      const p = PRODUCT_MAP[ing.productId];
      return Math.floor((Math.max(1, Math.ceil(ing.qty / p.packSize)) * p.packSize) / ing.qty);
    }),
  );
}

// ---------- Recommendation ----------
const dietAllows = (user: Diet, recipe: Diet) =>
  user === "nonveg" || recipe === "veg" || (user === "egg" && recipe === "egg");

const equipmentOk = (recipe: Recipe, user: Equipment[]) =>
  recipe.equipment.length === 0 || recipe.equipment.some((e) => user.includes(e));

export interface Recommendation {
  recipe: Recipe;
  cost: number;
  score: number;
  reasons: string[];
  gaps: string[]; // why it's only a near match
}

export function recommend(prefs: Preferences) {
  const band = label.budget(prefs.budget);
  const all: Recommendation[] = [];

  for (const recipe of RECIPES) {
    if (!dietAllows(prefs.diet, recipe.diet)) continue; // diet is never relaxed
    const cost = recipeCost(recipe);
    const n = recipe.nutrition;
    const gaps: string[] = [];
    if (cost > band.max) gaps.push(`₹${cost - band.max} over your budget`);
    if (recipe.time > prefs.time) gaps.push(`Takes ${recipe.time} min (you have ${prefs.time === 30 ? "20–30" : prefs.time})`);
    if (!equipmentOk(recipe, prefs.equipment))
      gaps.push(`Needs ${recipe.equipment.map(label.equipment).join(" / ").toLowerCase()}`);
    // goal floor: a recipe that clearly misses the goal can't be a full match
    if (prefs.goal === "high-protein" && n.protein < 12) gaps.push(`Only ${n.protein} g protein`);
    if (prefs.goal === "healthy" && n.calories > 550) gaps.push(`Heavier meal (${n.calories} kcal)`);
    if (prefs.goal === "filling" && n.calories < 250) gaps.push(`Light — only ${n.calories} kcal`);

    let score = 0;
    const reasons: string[] = [];

    // budget
    if (cost <= band.max) {
      reasons.push(cost >= band.min ? `Fits your ${band.label} budget at ₹${cost}` : `Only ₹${cost} — well under your ${band.label} budget`);
      score += cost >= band.min ? 20 : 8; // reward using the budget the student chose
      score += ((band.max - cost) / band.max) * 6;
    }

    // goal
    const goalMatch = recipe.goals.includes(prefs.goal);
    if (goalMatch) score += recipe.goals[0] === prefs.goal ? 34 : 26;
    switch (prefs.goal) {
      case "high-protein":
        score += n.protein * 1.3;
        score += Math.min((n.protein / Math.max(cost, 1)) * 40, 12); // protein per rupee (capped)
        if (n.protein >= 20) reasons.push(`${n.protein} g protein — ${Math.round(n.protein / (cost / 10))} g per ₹10`);
        else if (goalMatch) reasons.push(`${n.protein} g protein per serving`);
        break;
      case "healthy":
        score += n.fibre * 2 - n.fat * 0.4 + (n.calories < 420 ? 10 : 0);
        if (goalMatch) reasons.push(`${n.fibre} g fibre, ${n.calories} kcal — light and wholesome`);
        break;
      case "filling":
        score += n.calories / 18 + ((n.calories / Math.max(cost, 1)) * 2);
        if (goalMatch) reasons.push(`${n.calories} kcal for ₹${cost} — keeps you full`);
        break;
      case "balanced":
        score += n.protein >= 12 && n.carbs >= 25 ? 18 : 4;
        if (goalMatch) reasons.push(`Balanced: ${n.protein} g protein · ${n.carbs} g carbs · ${n.fat} g fat`);
        break;
    }

    // time & equipment
    if (recipe.time <= prefs.time) {
      const eq = recipe.equipment.length === 0
        ? "no equipment needed"
        : `on your ${recipe.equipment.filter((e) => prefs.equipment.includes(e)).map(label.equipment).join(" / ").toLowerCase()}`;
      reasons.push(`Ready in ${recipe.time} min, ${eq}`);
      score += 6;
    }

    // mode (soft preference)
    if (prefs.mode !== "any") {
      if (recipe.mode === prefs.mode) { score += 18; reasons.push(`${label.mode(recipe.mode)}, as you prefer`); }
      else score -= 6;
    }

    // diet affinity
    if (prefs.diet === "nonveg" && recipe.diet === "nonveg") score += 8;
    if (prefs.diet === "egg" && recipe.diet === "egg") score += 6;
    if (recipe.diet === "veg" && prefs.diet === "veg") reasons.push("100% vegetarian");

    all.push({ recipe, cost, score: Math.round(score), reasons: reasons.slice(0, 4), gaps });
  }

  const byScore = (a: Recommendation, b: Recommendation) => b.score - a.score;
  const matches = all.filter((r) => r.gaps.length === 0).sort(byScore);
  const near = all.filter((r) => r.gaps.length === 1).sort(byScore).slice(0, 4);
  return { matches, near };
}

export function cheaperAlternative(recipe: Recipe) {
  if (!recipe.cheaperAltId) return null;
  const alt = RECIPE_MAP[recipe.cheaperAltId];
  if (!alt) return null;
  const cost = recipeCost(recipe);
  const altCost = recipeCost(alt);
  if (altCost >= cost) return null;
  return {
    alt, cost, altCost, saving: cost - altCost,
    savingPct: Math.round(((cost - altCost) / cost) * 100),
    proteinDelta: alt.nutrition.protein - recipe.nutrition.protein,
    monthlySaving: (cost - altCost) * 12, // if cooked ~3x a week
  };
}

/** The cheapest recipe in the dataset with the same diet and >= 70% of the protein, for recipes without a curated alternative. */
export function findCheaperByProtein(recipe: Recipe) {
  const cost = recipeCost(recipe);
  return RECIPES.filter(
    (r) => r.id !== recipe.id && dietAllows(recipe.diet, r.diet) && r.nutrition.protein >= recipe.nutrition.protein * 0.7,
  )
    .map((r) => ({ r, c: recipeCost(r) }))
    .filter((x) => x.c < cost - 5)
    .sort((a, b) => a.c - b.c)[0]?.r;
}
