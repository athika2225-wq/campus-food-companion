// Turns a demo ingredient id (src/data/grocery.ts) into words to search for on the real Instamart.
// These are only search terms. Names, packs, prices and stock always come from Swiggy's response.

export interface SearchTerms {
  query: string;
  /** Separate products that together make up this ingredient, e.g. the four spices in a masala kit. */
  also?: string[];
  /** Different ingredients that also work in the recipe. Only searched when the user taps one. */
  swaps?: string[];
}

export const INSTAMART_TERMS: Record<string, SearchTerms> = {
  "paneer-200": { query: "paneer", swaps: ["tofu", "boiled chickpeas"] },
  "paneer-500": { query: "paneer", swaps: ["tofu"] },
  "tofu-200": { query: "tofu", swaps: ["paneer", "soya chunks"] },
  "chana-boiled": { query: "boiled chickpeas", swaps: ["kabuli chana"] },
  "chana-dry-500": { query: "kabuli chana", swaps: ["boiled chickpeas"] },
  "soya-200": { query: "soya chunks", swaps: ["tofu"] },
  "eggs-6": { query: "eggs" },
  "eggs-12": { query: "eggs" },
  "chicken-450": { query: "chicken breast boneless", swaps: ["eggs"] },
  "sprouts-200": { query: "moong sprouts", swaps: ["whole green moong"] },
  "pb-340": { query: "peanut butter", swaps: ["raw peanuts"] },
  "peanuts-500": { query: "raw peanuts", swaps: ["roasted peanuts"] },
  "curd-400": { query: "curd", swaps: ["greek yogurt"] },
  "milk-500": { query: "toned milk" },
  "cheese-10": { query: "cheese slices", swaps: ["cheese cubes"] },
  "onion-1kg": { query: "onion" },
  "onion-500": { query: "onion" },
  "tomato-500": { query: "tomato", swaps: ["tomato puree"] },
  "potato-1kg": { query: "potato" },
  "capsicum-250": { query: "green capsicum", swaps: ["cucumber"] },
  "cucumber-500": { query: "cucumber" },
  "spinach-250": { query: "palak", swaps: ["methi leaves"] },
  "lemon-4": { query: "lemon", swaps: ["lemon juice"] },
  "banana-6": { query: "banana" },
  "coriander-100": { query: "coriander leaves", also: ["green chilli"] },
  "oats-500": { query: "rolled oats", swaps: ["poha"] },
  "besan-500": { query: "besan" },
  "poha-500": { query: "thick poha", swaps: ["sooji rava"] },
  "rava-500": { query: "sooji rava", swaps: ["thick poha"] },
  "rice-1kg": { query: "sona masoori rice", swaps: ["basmati rice"] },
  "moong-500": { query: "yellow moong dal", swaps: ["masoor dal"] },
  "noodles-4": { query: "atta masala noodles" },
  "makhana-100": { query: "makhana", swaps: ["roasted peanuts"] },
  "wraps-6": { query: "whole wheat wraps", swaps: ["brown bread"] },
  "bread-16": { query: "brown bread", swaps: ["whole wheat wraps"] },
  "masala-100": { query: "turmeric powder", also: ["red chilli powder", "chaat masala", "garam masala"] },
  "oil-1l": { query: "sunflower oil", swaps: ["mustard oil"] },
  "oil-200": { query: "sunflower oil", swaps: ["mustard oil"] },
};
