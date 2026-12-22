import type { Dish, DishCategory, Partner, PickupPoint } from "@/lib/types";

// DEMONSTRATION DATA — fictional partners, illustrative prices.

export const CAMPUS = {
  id: "iit-kgp",
  name: "IIT Kharagpur",
  city: "Kharagpur, West Bengal",
  students: "16,000+ students",
};

export const OTHER_CAMPUSES = [
  { id: "iit-b", name: "IIT Bombay", city: "Mumbai" },
  { id: "bits-p", name: "BITS Pilani", city: "Pilani" },
  { id: "nit-t", name: "NIT Trichy", city: "Tiruchirappalli" },
];

export const HOSTELS = [
  "Nehru Hall",
  "Patel Hall",
  "Azad Hall",
  "Radhakrishnan Hall",
  "Lal Bahadur Shastri Hall",
  "Madan Mohan Malviya Hall",
  "Sarojini Naidu Hall",
  "Mother Teresa Hall",
  "Vidyasagar Hall",
  "Homi Bhabha Hall",
];

export const PARTNERS: Partner[] = [
  {
    id: "annapurna",
    name: "Annapurna Home Kitchen",
    cook: "Sunita Mahato",
    area: "Prembazar, 1.2 km from campus",
    rating: 4.6,
    ratingCount: 1284,
    since: "2024",
    speciality: "Ghar-jaisa dal, sabzi & paneer",
    kitchenType: "Home kitchen",
    hygieneScore: 4.8,
    verified: true,
    image: "/images/food/palak-paneer.jpg",
  },
  {
    id: "maa-tiffin",
    name: "Maa Tiffin Services",
    cook: "Rekha Das",
    area: "Puri Gate, 0.8 km",
    rating: 4.5,
    ratingCount: 962,
    since: "2023",
    speciality: "Bengali-style egg & chicken curry",
    kitchenType: "Tiffin service",
    hygieneScore: 4.6,
    verified: true,
    image: "/images/food/egg-curry.jpg",
  },
  {
    id: "fitbowl",
    name: "FitBowl Campus Kitchen",
    cook: "Arjun & Priya Sen",
    area: "Tech Market, inside campus",
    rating: 4.4,
    ratingCount: 731,
    since: "2025",
    speciality: "Protein bowls & sprouts",
    kitchenType: "Campus canteen",
    hygieneScore: 4.7,
    verified: true,
    image: "/images/food/sprouts-chaat.jpg",
  },
  {
    id: "punjab-rasoi",
    name: "Punjab Di Rasoi",
    cook: "Harpreet Kaur",
    area: "Gol Bazar, 2.1 km",
    rating: 4.3,
    ratingCount: 540,
    since: "2024",
    speciality: "Rajma, chole & dal makhani",
    kitchenType: "Home kitchen",
    hygieneScore: 4.5,
    verified: true,
    image: "/images/food/dal-makhani.jpg",
  },
];

export const CATEGORIES: { id: DishCategory | "all"; label: string; image: string }[] = [
  { id: "all", label: "All", image: "/images/food/dal.jpg" },
  { id: "dal", label: "Dal", image: "/images/food/dal.jpg" },
  { id: "paneer", label: "Paneer", image: "/images/food/paneer-bhurji.jpg" },
  { id: "egg", label: "Egg", image: "/images/food/egg-curry.jpg" },
  { id: "chicken", label: "Chicken", image: "/images/food/chicken-curry.jpg" },
  { id: "sabzi", label: "Sabzi", image: "/images/food/veg-sabzi.jpg" },
  { id: "bowls", label: "Bowls", image: "/images/food/rajma-rice.jpg" },
  { id: "sides", label: "Sides", image: "/images/food/raita.jpg" },
];

const d = (x: Omit<Dish, "available" | "stock"> & Partial<Pick<Dish, "available" | "stock">>): Dish => ({
  available: true,
  stock: 40,
  ...x,
});

export const DISHES: Dish[] = [
  d({
    id: "home-dal", name: "Home-style Dal", partnerId: "annapurna", category: "dal", diet: "veg",
    price: 35, portion: "250 ml bowl", protein: 9, calories: 180, prepMins: 10, rating: 4.6, ratingCount: 812,
    image: "/images/food/dal.jpg",
    description: "Slow-cooked arhar dal with a ghee-jeera tadka. Thick, comforting and just like home.",
    tags: ["Bestseller", "Mess saver"], pairsWith: "Pairs with plain rice or rotis from your mess",
  }),
  d({
    id: "paneer-bhurji", name: "Paneer Bhurji", partnerId: "annapurna", category: "paneer", diet: "veg",
    price: 65, portion: "150 g bowl", protein: 18, calories: 290, prepMins: 15, rating: 4.7, ratingCount: 1032,
    image: "/images/food/paneer-bhurji.jpg",
    description: "Fresh paneer scrambled with onion, tomato and green chilli. 100 g paneer in every portion.",
    tags: ["Bestseller", "High protein"], pairsWith: "Adds 18 g protein to a roti-sabzi mess thali",
  }),
  d({
    id: "egg-curry", name: "Egg Curry", partnerId: "maa-tiffin", category: "egg", diet: "egg",
    price: 45, portion: "2 eggs + gravy", protein: 13, calories: 240, prepMins: 12, rating: 4.5, ratingCount: 688,
    image: "/images/food/egg-curry.jpg",
    description: "Two boiled eggs in a Bengali-style onion-tomato gravy with a hint of mustard oil.",
    tags: ["Value pick"], pairsWith: "Turns plain mess rice into a full meal",
  }),
  d({
    id: "chicken-curry", name: "Chicken Curry", partnerId: "maa-tiffin", category: "chicken", diet: "nonveg",
    price: 75, portion: "4 pcs + gravy", protein: 22, calories: 340, prepMins: 18, rating: 4.6, ratingCount: 904,
    image: "/images/food/chicken-curry.jpg",
    description: "Home-style chicken curry, four bone-in pieces in a light, spiced gravy.",
    tags: ["Weekend favourite", "High protein"], pairsWith: "Sunday upgrade for your mess dinner",
  }),
  d({
    id: "sprouts-bowl", name: "Sprouts Protein Bowl", partnerId: "fitbowl", category: "bowls", diet: "veg",
    price: 40, portion: "200 g bowl", protein: 14, calories: 210, prepMins: 5, rating: 4.4, ratingCount: 455,
    image: "/images/food/sprouts-chaat.jpg",
    description: "Moong sprouts, chana, cucumber, onion, lemon and chaat masala. No oil.",
    tags: ["Healthy", "High protein"], pairsWith: "Light protein boost before the gym",
  }),
  d({
    id: "veg-sabzi", name: "Vegetable Sabzi", partnerId: "annapurna", category: "sabzi", diet: "veg",
    price: 35, portion: "200 g bowl", protein: 5, calories: 160, prepMins: 10, rating: 4.3, ratingCount: 390,
    image: "/images/food/veg-sabzi.jpg",
    description: "Seasonal aloo-gobi dry sabzi cooked with jeera and turmeric.",
    tags: ["Mess saver"], pairsWith: "Swap out a mess sabzi you don't like",
  }),
  d({
    id: "rajma-rice", name: "Mini Rajma Rice Bowl", partnerId: "punjab-rasoi", category: "bowls", diet: "veg",
    price: 69, portion: "350 g bowl", protein: 15, calories: 420, prepMins: 12, rating: 4.6, ratingCount: 721,
    image: "/images/food/rajma-rice.jpg",
    description: "Punjabi rajma simmered overnight, served over jeera rice. A complete mini meal.",
    tags: ["Filling", "Bestseller"], pairsWith: "A full meal when you skip the mess",
  }),
  d({
    id: "chole", name: "Amritsari Chole", partnerId: "punjab-rasoi", category: "dal", diet: "veg",
    price: 45, portion: "250 ml bowl", protein: 11, calories: 260, prepMins: 10, rating: 4.4, ratingCount: 402,
    image: "/images/food/chole.jpg",
    description: "Dark, tangy chickpea curry with whole spices.",
    tags: ["Value pick"], pairsWith: "Great with mess rotis or rice",
  }),
  d({
    id: "dal-makhani", name: "Dal Makhani", partnerId: "punjab-rasoi", category: "dal", diet: "veg",
    price: 55, portion: "250 ml bowl", protein: 10, calories: 310, prepMins: 10, rating: 4.7, ratingCount: 566,
    image: "/images/food/dal-makhani.jpg",
    description: "Creamy black dal slow-cooked for 8 hours with butter.",
    tags: ["Indulgent"], pairsWith: "Makes a festive meal out of plain rotis",
  }),
  d({
    id: "palak-paneer", name: "Palak Paneer", partnerId: "annapurna", category: "paneer", diet: "veg",
    price: 70, portion: "200 g bowl", protein: 16, calories: 300, prepMins: 15, rating: 4.5, ratingCount: 488,
    image: "/images/food/palak-paneer.jpg",
    description: "Paneer cubes in a smooth spinach gravy, mildly spiced.",
    tags: ["Iron rich"], pairsWith: "Pairs with mess rotis",
  }),
  d({
    id: "egg-bhurji", name: "Anda Bhurji", partnerId: "maa-tiffin", category: "egg", diet: "egg",
    price: 40, portion: "3 eggs", protein: 18, calories: 260, prepMins: 8, rating: 4.5, ratingCount: 612,
    image: "/images/food/egg-bhurji.jpg",
    description: "Three eggs scrambled street-style with onion, tomato and pav bhaji masala.",
    tags: ["High protein", "Value pick"], pairsWith: "18 g protein for ₹40 — cheapest protein on the menu",
  }),
  d({
    id: "boiled-eggs", name: "Boiled Eggs (2)", partnerId: "fitbowl", category: "egg", diet: "egg",
    price: 22, portion: "2 eggs", protein: 12, calories: 140, prepMins: 3, rating: 4.3, ratingCount: 298,
    image: "/images/food/boiled-eggs.jpg",
    description: "Two boiled eggs with salt & pepper sachet.",
    tags: ["Add-on"], pairsWith: "Quick protein add-on to any meal",
  }),
  d({
    id: "soya-curry", name: "Soya Chunk Curry", partnerId: "fitbowl", category: "bowls", diet: "veg",
    price: 45, portion: "200 g bowl", protein: 20, calories: 250, prepMins: 10, rating: 4.2, ratingCount: 244,
    image: "/images/food/soya-curry.jpg",
    description: "Soya chunks in a tomato-onion masala. The best veg protein per rupee.",
    tags: ["High protein"], pairsWith: "Vegetarian? Get 20 g protein for ₹45",
  }),
  d({
    id: "khichdi", name: "Moong Dal Khichdi", partnerId: "annapurna", category: "bowls", diet: "veg",
    price: 50, portion: "300 g bowl", protein: 12, calories: 350, prepMins: 15, rating: 4.4, ratingCount: 210,
    image: "/images/food/khichdi.jpg",
    description: "Comforting rice and moong dal khichdi with ghee. Gentle on the stomach.",
    tags: ["Comfort food"], pairsWith: "For days you're under the weather",
  }),
  d({
    id: "raita", name: "Boondi Raita", partnerId: "punjab-rasoi", category: "sides", diet: "veg",
    price: 20, portion: "150 g cup", protein: 5, calories: 110, prepMins: 3, rating: 4.3, ratingCount: 190,
    image: "/images/food/raita.jpg",
    description: "Chilled curd with boondi, roasted jeera and mint.",
    tags: ["Add-on"], pairsWith: "Cools down a spicy mess curry",
  }),
  d({
    id: "roti-pack", name: "Phulka Roti (4)", partnerId: "annapurna", category: "sides", diet: "veg",
    price: 24, portion: "4 rotis", protein: 6, calories: 280, prepMins: 8, rating: 4.4, ratingCount: 350,
    image: "/images/food/roti.jpg",
    description: "Soft, hand-rolled phulkas with a light brush of ghee.",
    tags: ["Add-on"], pairsWith: "Mess ran out of rotis? We've got you",
  }),
  d({
    id: "jeera-rice", name: "Jeera Rice", partnerId: "punjab-rasoi", category: "sides", diet: "veg",
    price: 30, portion: "200 g bowl", protein: 4, calories: 260, prepMins: 5, rating: 4.2, ratingCount: 160,
    image: "/images/food/jeera-rice.jpg",
    description: "Fluffy basmati tempered with cumin and ghee.",
    tags: ["Add-on"], pairsWith: "Pairs with any dal or curry",
    available: false, stock: 0,
  }),
];

export const PICKUP_POINTS: PickupPoint[] = [
  {
    id: "nehru-gate", name: "Nehru Hall Gate", landmark: "Next to the night canteen",
    hostels: ["Nehru Hall", "Azad Hall", "Patel Hall"], walkMins: 2, hours: "12 PM – 10 PM",
  },
  {
    id: "tech-market", name: "Tech Market Pickup Bay", landmark: "Opposite the stationery shop",
    hostels: ["Radhakrishnan Hall", "Vidyasagar Hall", "Homi Bhabha Hall"], walkMins: 4, hours: "11 AM – 11 PM",
  },
  {
    id: "lbs-mmm", name: "LBS–MMM Common Point", landmark: "Between LBS and MMM Halls",
    hostels: ["Lal Bahadur Shastri Hall", "Madan Mohan Malviya Hall"], walkMins: 3, hours: "12 PM – 10 PM",
  },
  {
    id: "girls-zone", name: "SN–MT Hall Kiosk", landmark: "Main gate of SN Hall",
    hostels: ["Sarojini Naidu Hall", "Mother Teresa Hall"], walkMins: 2, hours: "12 PM – 9:30 PM",
  },
  {
    id: "main-building", name: "Main Building Kiosk", landmark: "Near Gate 2, beside the ATM",
    hostels: [], walkMins: 6, hours: "11 AM – 6 PM",
  },
];

export const PROTEIN_FILTERS = [
  { id: "any", label: "Any protein", min: 0 },
  { id: "10", label: "10 g+", min: 10 },
  { id: "15", label: "15 g+", min: 15 },
  { id: "20", label: "20 g+", min: 20 },
] as const;

export const PRICE_FILTERS = [
  { id: "any", label: "Any price", max: Infinity },
  { id: "40", label: "Under ₹40", max: 40 },
  { id: "60", label: "Under ₹60", max: 60 },
  { id: "80", label: "Under ₹80", max: 80 },
] as const;

// DEMONSTRATION DATA — what the hostel mess is serving, used by "Complete your mess meal".
export const MESS_MENU: { meal: "Lunch" | "Dinner"; items: string[]; missing: string; suggest: string[] }[] = [
  { meal: "Lunch", items: ["Rice", "Roti", "Arhar dal (thin)", "Aloo bhaji", "Salad"], missing: "Low on protein", suggest: ["paneer-bhurji", "egg-bhurji", "soya-curry"] },
  { meal: "Dinner", items: ["Rice", "Roti", "Mixed veg", "Papad"], missing: "No dal or protein tonight", suggest: ["home-dal", "paneer-bhurji", "egg-curry", "chicken-curry"] },
];
