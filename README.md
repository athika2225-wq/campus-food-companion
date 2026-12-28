# Campus Food Companion

**Your Food. Your Budget. Your Choice.** A functional prototype for *Swiggy Food for Thought 2.0*.

A campus-first food ecosystem for college students, demonstrated at **IIT Kharagpur**:

- **Complete My Meal**: order affordable single portions (dal ₹35, egg curry ₹45, paneer bhurji ₹65…) from verified local cooks to top up a mess meal. Orders are collected at grouped hostel pickup points, so there is no delivery fee.
- **CookSmart**: a deterministic meal planner. You give it your budget, diet, goal, equipment, time and cooking style; it returns ranked recipes with a cost breakdown, a "make this meal cheaper" optimiser, and an Instamart-style grocery basket.
- **Supporting tools**: a food partner dashboard, grouped campus pickup batches, and a Swiggy pilot operations dashboard.

> ⚠️ **Prototype.** A competition prototype. Everything is demonstration data by default. In the optional MCP mode, the **Shop on Instamart** page reads addresses and products from Swiggy's staging server. No real order is placed and no payment is taken in any mode.

---

## Setup & running

Requirements: **Node.js 20+** (tested with Node 26) and npm.

```bash
npm install
npm run dev          # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

Other scripts: `npm run lint` (ESLint) and `npx tsc --noEmit` (type check).

Demo state is stored in your browser's **localStorage**: cart, orders, menu edits and grocery basket. To start fresh before a presentation, use **Profile → Reset demo data**.

---

## Demo script (3–5 minutes)

### Journey A: Complete My Meal
1. Open `/`. **Continue with IIT Kharagpur** → **Continue as guest** (or sign in with any 10-digit number and demo OTP `1234`) → choose **Nehru Hall** → **Start exploring**.
2. On Home, see **Complete your mess meal**: tonight's (demo) mess menu is low on protein, and matching bowls are suggested.
3. Open **Complete My Meal** and filter by **Pure veg** and **Protein 15 g+**.
4. Open **Paneer Bhurji** → **Add to cart** → open the cart.
5. The pickup point is preselected (**Nehru Hall Gate**, nearest to your hostel). Pick a time slot and review the bill: ₹65 + ₹2 packaging + ₹3 platform fee = **₹70**, delivery **FREE**.
6. **Place order** → **Confirm & pay** (simulated). You get an **order ID** and a **4-digit pickup code**.
7. Tracking moves automatically through *placed → confirmed → preparing → ready* (about 25 s). Enter the pickup code under **Demo controls**, or verify it from the partner dashboard, and the order becomes **collected**.

### Journey B: CookSmart
1. Open **CookSmart** and choose **₹75–100** → **Vegetarian** → **High protein** → **Induction** → **10 min** → **No preference** → **Show my meals**.
2. You get 7 ranked matches, each showing why it fits ("Fits your ₹75–100 budget at ₹94", "29 g protein…", "Ready in 10 min on your induction"). There is also an *Almost a match* section.
3. Open **Paneer Protein Bowl**: ingredients and quantities, per-ingredient cost bars, steps, nutrition.
4. Under **Make this meal cheaper**, the Chickpea Protein Bowl costs **₹67 instead of ₹94**, saving ₹27 (29%), with the substitutions listed.
5. Open **Shop ingredients**. For each ingredient you see quantity needed, pack size, demo price, alternatives, and the *recipe uses ₹X* vs *you buy ₹Y* split. Tap **Add all ingredients** (₹329 in packs) and open the basket: total **₹333** (₹4 handling fee, free delivery above ₹199).

### Partner & ops
- `/partner`: incoming orders (the one you just placed is highlighted). Accept or reject (with a reason), start preparing, mark ready, and verify the pickup code. Also shows KPIs and charts of popular dishes and orders by pickup window. Use the sidebar to switch between partners.
- `/partner/menu`: toggle availability, edit price, portion, prep time and stock, or add a dish. Changes show up in the student app immediately.
- `/partner/batches`: grouped campus pickup. For example, *Nehru Hall Gate · 8:00–8:30 PM: 12 orders, 18 food items* and *Tech Market: 8 orders, 11 items*. Each batch has a pipeline, an item-quantity breakdown, and **Start cooking** / **Drop at point** actions.
- `/admin`: pilot KPIs (student users, total and completed orders, average order value, repeat rate, active partners, pickup success), a revenue trend (7/14/28 days, with a table view), popular dishes (live), orders by window, the CookSmart funnel, and a partner performance table.

---

## Live vs simulated

| Area | Status | Notes |
|---|---|---|
| Swiggy food discovery / menus / cart | **Simulated** | Live Swiggy Food is not integrated yet. The catalogue lives in `src/data/catalog.ts`. |
| Instamart via **Shop ingredients on Instamart** | **Simulated by default** | A real MCP client talking to a mock Swiggy server running next to the app, or read-only to Swiggy staging. Cart and checkout are always a demo. See [Instamart demo](#instamart-demo-mock-and-mcp-modes). |
| Demo grocery basket | **Simulated** | Fictional brands with demo pack sizes and prices (`src/data/grocery.ts`). "Checkout" produces an `IM-DEMO-…` reference only. |
| Order placement, payment, tracking | **Simulated** | Orders are stored in localStorage. Status changes come from a local "kitchen simulator" (toggle on the tracking page) or from partner dashboard actions. |
| Sign-in / OTP | **Simulated** | No SMS is sent; the OTP is always `1234`. |
| CookSmart recommendations | **Real logic, demo data** | Deterministic filtering and scoring in `src/lib/cooksmart.ts`. No external AI API. |
| Cost & bill calculations | **Real logic, demo prices** | `computeBill`, `recipeCost` and `groceryBasket` compute from the datasets. |
| Partner ↔ student sync | **Real (in-browser)** | One shared store: partner actions update student tracking, and menu edits update the catalogue. |
| Admin KPIs & trends | **Illustrative** | Marked "Illustrative data". Panels marked **LIVE** are computed from the orders in your session. |

---

## Instamart demo (mock and MCP modes)

| Command | Addresses and products | Cart | Checkout |
|---|---|---|---|
| `npm run demo` | Simulated | Simulated, on the mock server | Simulated |
| `npm run start:demo` (public website) | Simulated | Simulated, on the mock server, one per visitor | Simulated |
| `npm run demo:mcp` | Read from Swiggy **staging** | Demo cart in the browser, not sent to Swiggy | Simulated |

To switch, stop one command (Ctrl+C) and run the other. Both open at `http://localhost:3000`. Plain `npm run dev` is also in mock mode but does not start the mock server.

**Demo path:** open a recipe → **Shop ingredients** → **Shop ingredients on Instamart** → **Connect** → choose an address → pick products → **Add to demo cart** → **Simulate checkout**.

**Before presenting:** run `npm run demo` with internet on and click through the path once, so pages are compiled and the font is downloaded. If the Instamart page ever fails, use the grocery basket on the recipe's **Shop ingredients** tab; it needs no server.

- **MCP mode needs staging access from Swiggy** and `SWIGGY_SESSION_SECRET` in `.env.local`. Without access, sign-in fails and the app says so. It never falls back to production: `src/lib/swiggy/config.ts` refuses that address.
- **Allowed tools:** `ALLOWED_TOOLS` in `src/lib/swiggy/mcp.ts`. MCP mode allows only `get_addresses` and `search_products`. Order and payment tools are blocked in both modes.
- **Show the MCP connection:** once connected, open `/api/swiggy/instamart/tools` to see the tools the server offers and which ones this app may use.
- **Tests:** `npm test` uses the mock server and never contacts Swiggy.

### Public demo (Render)

`npm run start:demo` runs the production build and the mock server together. It is always in mock mode, whatever the environment says. Only the app is public; the mock listens on `localhost:4010` inside the server.

| Render setting | Value |
|---|---|
| Service type | One **Web Service**, language **Node** |
| Build command | `npm ci && npm run build` |
| Start command | `npm run start:demo` |
| Environment variable | `NODE_VERSION` = `26.15.1` |

No secrets are needed. Render sets `PORT` and `RENDER_EXTERNAL_URL` itself; set `APP_BASE_URL` only if you add a custom domain. Keep it to one instance: sign-ins and carts are in memory, so a restart clears them and visitors press **Connect** again.

To try it on your own computer: `npm run build`, then `npm run start:demo`, then open `http://localhost:3000`.

---

## How CookSmart works

`recommend(prefs)` in `src/lib/cooksmart.ts`:

1. **Diet** is a hard filter and is never relaxed (vegetarian ⊂ eggetarian ⊂ non-vegetarian).
2. **Hard checks**, each producing a "gap" if failed:
   - cost ≤ budget maximum;
   - time ≤ available time;
   - equipment: the recipe needs any one of its listed appliances, or none;
   - a goal floor (high-protein needs at least 12 g protein; healthy means ≤ 550 kcal; filling means ≥ 250 kcal).
3. **Scoring**:
   - goal match, plus a goal-specific nutrition score (protein, protein per ₹, fibre, calories per ₹);
   - a bonus for using the chosen budget band;
   - a time/equipment fit bonus;
   - a soft preparation-mode preference;
   - diet affinity.
4. Recipes with **0 gaps** are the matches. Recipes with **exactly 1 gap** are shown as *Almost a match*, labelled with the reason.
5. **Cost per serving** is pro-rated from pack price: `qty × price / packSize`. The **grocery basket** buys whole packs (`ceil(qty / packSize)`), so the consumption cost and the purchase cost are shown separately, along with leftovers.

---

## Project structure

```
src/
  app/
    page.tsx                 Landing + onboarding (campus → sign-in/guest → hostel)
    (student)/               Student app (header, bottom nav, floating cart bar)
      home/ explore/ profile/ orders/ orders/[id]/
      meal/ meal/[id]/ cart/
      cooksmart/ cooksmart/results/ recipes/[id]/ groceries/
    (ops)/                   Dashboards (sidebar shell)
      partner/ partner/menu/ partner/batches/ admin/
  components/                ui kit, shells, dish cards, providers (hydration, toasts, kitchen simulator)
  data/                      catalog.ts, recipes.ts, grocery.ts (demo datasets)
  lib/                       types, store (Zustand + localStorage), cooksmart engine, billing/slots, batching, seed orders
public/images/food/          Openly licensed photos (see IMAGE_CREDITS.md)
```

**Stack:** Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS v4, Lucide icons, Recharts, Zustand.

## Credits

Food photos come from Wikimedia Commons under CC BY / CC BY-SA / public-domain licences. Per-file attribution is in [IMAGE_CREDITS.md](IMAGE_CREDITS.md). A few products without a suitable licensed photo (oil, cheese, chicken, makhana) use a styled placeholder tile. Partner names, cooks, brands and the mess menu are fictional. Hostel names are used only to place the demo on the IIT Kharagpur campus.
