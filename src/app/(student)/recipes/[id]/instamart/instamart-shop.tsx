"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, ChevronLeft, Info, MapPin, RefreshCw, Repeat, Search, SearchX, ShoppingBasket, TriangleAlert, Unplug } from "lucide-react";
import { PRODUCT_MAP } from "@/data/grocery";
import { INSTAMART_TERMS } from "@/data/instamart-terms";
import { RECIPE_MAP } from "@/data/recipes";
import { fmtQty } from "@/lib/cooksmart";
import { addToDemoCart, emptyDemoCart, loadDemoCart, saveDemoCart, setDemoQuantity } from "@/lib/demo-cart";
import { api, ApiError } from "@/lib/swiggy-api";
import type { InstamartCart, InstamartSearch, InstamartVariant, SwiggyAddress, SwiggyMode, SwiggyStatus } from "@/lib/swiggy/types";
import type { Recipe } from "@/lib/types";
import { cn, inr } from "@/lib/utils";
import { useToast } from "@/components/providers";
import { LiveBadge, PoweredByInstamart } from "@/components/swiggy";
import { Badge, Button, Card, DemoBadge, EmptyState, Img, LinkButton, QtyStepper, Skeleton } from "@/components/ui";

const LOGIN_ERRORS: Record<string, string> = {
  cancelled: "Sign-in was cancelled. Nothing was connected.",
  expired: "That sign-in took too long or was already used. Please try again.",
  failed: "Sign-in did not complete. Please try again, or use the demo basket below.",
};

const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
const money = (n: number) => inr(n, Number.isInteger(n) ? 0 : 2);

type Results = { state: "loading" | "ready" | "error"; query: string; data?: InstamartSearch; error?: string };
type Picked = Record<string, { variant: InstamartVariant; quantity: number }>;

export function InstamartShop({ id }: { id: string }) {
  const recipe = RECIPE_MAP[id];
  const loginError = useSearchParams().get("swiggy_error");
  const [status, setStatus] = useState<SwiggyStatus | null>(null);
  const [problem, setProblem] = useState<string | null>(loginError ? (LOGIN_ERRORS[loginError] ?? null) : null);

  const loadStatus = useCallback(
    () => api<SwiggyStatus>("status").then(setStatus, (e) => { setProblem(messageOf(e)); setStatus({ mode: "mock", configured: false, instamart: { connected: false } }); }),
    [],
  );
  useEffect(() => { void loadStatus(); }, [loadStatus]);

  const onSignedOut = useCallback((message: string | null) => {
    setProblem(message);
    setStatus((s) => ({ mode: s?.mode ?? "mock", configured: true, instamart: { connected: false } }));
  }, []);

  if (!recipe) {
    return <EmptyState icon={<SearchX className="size-7" />} title="Recipe not found" text="Try another recommendation." action={<LinkButton href="/cooksmart">Back to CookSmart</LinkButton>} />;
  }

  return (
    <div className="px-4 pb-36 pt-4 md:pb-28">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/recipes/${id}`} className="grid size-9 place-items-center rounded-full bg-white shadow-card ring-1 ring-line" aria-label="Back to recipe"><ChevronLeft className="size-5" /></Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">Shop on Instamart</h1>
          <p className="truncate text-[12.5px] text-muted">Ingredients for {recipe.name}</p>
        </div>
        {status?.mode === "mock" && <DemoBadge text="Simulated data" />}
        {status?.mode === "mcp" && status.instamart.connected && <LiveBadge />}
      </div>
      {status?.mode === "mcp" && <PoweredByInstamart className="mt-2" />}
      {status?.mode === "mock" && <p className="mt-2 text-[12.5px] text-muted">Instamart-style demo. These products, prices and addresses are made up and do not come from Swiggy.</p>}

      {problem && <Notice tone="amber" className="mt-2">{problem}</Notice>}

      {!status ? (
        <div className="mt-4 space-y-3" aria-busy="true"><Skeleton className="h-24 w-full" /><Skeleton className="h-40 w-full" /></div>
      ) : !status.instamart.connected ? (
        <Connect id={id} mode={status.mode} configured={status.configured} />
      ) : (
        <Shop recipe={recipe} mode={status.mode} onSignedOut={onSignedOut} />
      )}
    </div>
  );
}

function Connect({ id, mode, configured }: { id: string; mode: SwiggyMode; configured: boolean }) {
  const mock = mode === "mock";
  return (
    <Card className="mt-4 p-6 text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-500"><ShoppingBasket className="size-7" /></div>
      <h2 className="mt-3 text-lg font-extrabold">{!configured ? "Instamart shopping is not available here" : mock ? "Connect to simulated Instamart" : "Connect your Instamart account"}</h2>
      <p className="mx-auto mt-1 max-w-md text-[14px] text-muted">
        {!configured
          ? "Swiggy access has not been set up on this server. The demo basket works as usual."
          : mock
            ? "This is a simulated sign-in. No Swiggy account, phone number or OTP is needed, and Swiggy is not contacted."
            : "You will sign in on Swiggy's own staging page with your phone number and OTP. This app never sees your OTP. It can only read addresses and products."}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {configured && (
          // A plain link: this leaves the app for Swiggy's sign-in page.
          <a href={`/api/swiggy/instamart/connect?returnTo=${encodeURIComponent(`/recipes/${id}/instamart`)}`} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 text-[15px] font-semibold text-white hover:bg-brand-600">
            {mock ? "Connect (simulated)" : "Connect Instamart"} <ArrowRight className="size-4" />
          </a>
        )}
        <LinkButton size="lg" variant="secondary" href={`/recipes/${id}`}>Use the demo basket</LinkButton>
      </div>
    </Card>
  );
}

type Order = { id: string; packs: number; total: string; address?: string };

function Shop({ recipe, mode, onSignedOut }: { recipe: Recipe; mode: SwiggyMode; onSignedOut: (message: string | null) => void }) {
  const toast = useToast();
  const [addresses, setAddresses] = useState<SwiggyAddress[] | null>(null);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, Results>>({});
  const [picked, setPicked] = useState<Picked>({});
  const [cart, setCart] = useState<InstamartCart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const run = useRef(0); // increases when the address changes, so late answers for the old one are ignored
  const started = useRef(false);

  const fail = useCallback((e: unknown): string => {
    if (e instanceof ApiError && e.code === "auth_required") onSignedOut(e.message);
    return messageOf(e);
  }, [onSignedOut]);

  const search = useCallback(async (key: string, query: string, address: string): Promise<boolean> => {
    const mine = run.current;
    setResults((r) => ({ ...r, [key]: { state: "loading", query } }));
    let next: Results;
    let ok = true;
    try {
      next = { state: "ready", query, data: await api<InstamartSearch>(`instamart/search?${new URLSearchParams({ q: query, addressId: address })}`) };
    } catch (e) {
      ok = !(e instanceof ApiError && ["auth_required", "rate_limited", "tool_changed"].includes(e.code));
      next = { state: "error", query, error: fail(e) };
    }
    // Ignore this answer if the address changed or the user has since searched for something else.
    if (mine === run.current) setResults((r) => (r[key]?.query === query ? { ...r, [key]: next } : r));
    return ok;
  }, [fail]);

  const chooseAddress = useCallback(async (address: string) => {
    const mine = ++run.current;
    setAddressId(address);
    setPicked({});
    setConflict(null);
    setResults({});
    // One at a time: Swiggy asks apps not to send bursts of parallel calls.
    for (const { productId } of recipe.ingredients) {
      if (mine !== run.current) return;
      if (!(await search(productId, INSTAMART_TERMS[productId].query, address))) return;
    }
  }, [recipe, search]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const found = await api<{ addresses: SwiggyAddress[]; needsChoice: boolean }>("instamart/addresses");
      setAddresses(found.addresses);
      setCart(mode === "mcp" ? loadDemoCart() : await api<InstamartCart>("instamart/cart").catch((e) => { setError(fail(e)); return null; }));
      if (!found.needsChoice) void chooseAddress(found.addresses[0].id);
    } catch (e) {
      setError(fail(e));
    }
  }, [chooseAddress, fail, mode]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void load();
  }, [load]);

  const changeCart = async (init: { method: string; body?: unknown }, done?: string) => {
    setBusy(true);
    setError(null);
    try {
      setCart(await api<InstamartCart>("instamart/cart", init));
      setConflict(null);
      if (done) toast(done);
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.code === "cart_conflict") {
        setConflict(e.message);
        return false;
      }
      setError(fail(e));
      // The change may or may not have reached Swiggy, so show what is really in the cart.
      if (!(e instanceof ApiError && e.code === "auth_required")) await api<InstamartCart>("instamart/cart").then(setCart, () => {});
      return false;
    } finally {
      setBusy(false);
    }
  };

  /** MCP mode only: the cart stays in this browser, so nothing is sent to Swiggy. */
  const keepCart = (next: InstamartCart) => {
    saveDemoCart(next);
    setCart(next);
  };

  const lines = Object.values(picked);
  const packs = lines.reduce((n, l) => n + l.quantity, 0);

  const addPicked = async (replaceOtherAddress = false) => {
    if (mode === "mcp") {
      const address = addresses?.find((a) => a.id === addressId);
      if (!address) return;
      const current = cart ?? emptyDemoCart();
      const elsewhere = current.items.length > 0 && current.addressId !== address.id;
      if (elsewhere && !replaceOtherAddress) {
        setConflict(`Your demo cart already has ${current.items.length} item(s) for a different address. Adding these will empty that cart first.`);
        return;
      }
      keepCart(addToDemoCart(elsewhere ? emptyDemoCart() : current, address, lines));
      setConflict(null);
      setPicked({});
      toast("Demo cart updated");
      return;
    }
    const items = lines.map(({ variant: v, quantity }) => ({ spinId: v.spinId, skuId: v.skuId, name: v.name, quantity }));
    if (await changeCart({ method: "POST", body: { addressId, items, replaceOtherAddress } }, "Demo cart updated")) setPicked({});
  };

  const setCartItem = (spinId: string, quantity: number) => {
    if (mode === "mcp") keepCart(setDemoQuantity(cart ?? emptyDemoCart(), spinId, quantity));
    else void changeCart({ method: "PATCH", body: { addressId: addressId ?? cart?.addressId, spinId, quantity } });
  };

  /** Simulated in both modes: it only shows a confirmation and empties the demo cart. No order or payment call exists. */
  const simulateCheckout = async () => {
    if (!cart?.items.length) return;
    const done: Order = {
      id: `IM-DEMO-${Math.floor(10000 + Math.random() * 90000)}`,
      packs: cart.items.reduce((n, i) => n + i.quantity, 0),
      total: cart.toPay?.value ?? "",
      address: cart.address,
    };
    if (mode === "mcp") keepCart(emptyDemoCart());
    else if (!(await changeCart({ method: "DELETE" }))) return;
    setPicked({});
    setOrder(done);
    window.scrollTo({ top: 0 });
  };

  const setQuantity = (variant: InstamartVariant, quantity: number) =>
    setPicked((p) => {
      const next = { ...p };
      if (quantity > 0) next[variant.spinId] = { variant, quantity };
      else delete next[variant.spinId];
      return next;
    });

  const disconnect = async () => {
    try {
      await api("instamart/disconnect", { method: "POST" });
      onSignedOut(null);
    } catch (e) {
      setError(messageOf(e));
    }
  };

  if (order) return <Confirmation order={order} mode={mode} onAgain={() => setOrder(null)} />;

  if (!addresses) {
    return error
      ? (
        <>
          <Notice tone="red" className="mt-4" action={<Button size="sm" variant="secondary" onClick={() => void load()}>Try again</Button>}>{error}</Notice>
          <LinkButton className="mt-3" variant="secondary" href={`/recipes/${recipe.id}`}>Use the demo basket</LinkButton>
        </>
      )
      : <div className="mt-4 space-y-3" aria-busy="true"><p className="text-[13px] text-muted">Loading addresses…</p><Skeleton className="h-24 w-full" /></div>;
  }

  return (
    <>
      {error && <Notice tone="red" className="mt-3">{error}</Notice>}

      <Card className="mt-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-[15px] font-extrabold"><MapPin className="size-4 text-brand-500" /> Deliver to</h2>
          <button onClick={() => void disconnect()} className="flex items-center gap-1 text-[12px] font-semibold text-muted hover:text-ink"><Unplug className="size-3.5" /> Disconnect</button>
        </div>
        {addresses.length === 0 ? (
          <p className="mt-2 text-[13.5px] text-muted">Your Swiggy account has no saved address. Add one in the Swiggy app, then reload this page.</p>
        ) : (
          <>
            {!addressId && <p className="mt-1 text-[13px] text-muted">Choose an address. Prices and stock depend on it.</p>}
            <div className="mt-3 grid max-h-64 gap-2 overflow-y-auto p-0.5 sm:grid-cols-2">
              {addresses.map((a) => (
                <button key={a.id} disabled={busy} aria-pressed={a.id === addressId} onClick={() => { if (a.id !== addressId) void chooseAddress(a.id); }} className={cn("rounded-xl p-3 text-left ring-1 transition disabled:opacity-50", a.id === addressId ? "bg-brand-50 ring-2 ring-brand-500" : "bg-white ring-line hover:ring-ink/30")}>
                  <span className="flex items-center gap-1.5 text-[13.5px] font-bold">{a.label} {a.suggested && <Badge>Suggested</Badge>}</span>
                  <span className="mt-0.5 line-clamp-2 text-[12px] text-muted">{a.line}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </Card>

      <div className="mt-4 grid gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          {addressId && recipe.ingredients.map((ing) => (
            <Ingredient
              key={ing.productId}
              productId={ing.productId}
              needs={fmtQty(ing.qty, PRODUCT_MAP[ing.productId].unit)}
              result={results[ing.productId]}
              picked={picked}
              disabled={busy}
              onSearch={(q) => void search(ing.productId, q, addressId)}
              onQuantity={setQuantity}
            />
          ))}
        </div>
        <div className="lg:sticky lg:top-20 lg:self-start">
          <CartPanel
            cart={cart}
            busy={busy}
            mode={mode}
            canEdit={!!(addressId ?? cart?.addressId)}
            onRefresh={() => void changeCart({ method: "GET" })}
            onQuantity={setCartItem}
            onCheckout={() => void simulateCheckout()}
          />
        </div>
      </div>

      {(packs > 0 || conflict) && (
        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-line bg-white p-3 md:bottom-0">
          <div className="mx-auto max-w-3xl">
            {conflict ? (
              <div role="alert">
                <p className="text-[13.5px] font-semibold text-ink-2">{conflict}</p>
                <div className="mt-2 flex gap-2">
                  <Button className="flex-1" variant="secondary" disabled={busy} onClick={() => setConflict(null)}>Keep my current cart</Button>
                  <Button className="flex-1" variant="danger" disabled={busy} onClick={() => void addPicked(true)}>Empty it and add these</Button>
                </div>
              </div>
            ) : (
              <Button size="lg" className="w-full" disabled={busy} onClick={() => void addPicked()}>
                <ShoppingBasket className="size-5" /> {busy ? "Updating your demo cart…" : `Add ${packs} pack${packs > 1 ? "s" : ""} to demo cart`}
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Ingredient({ productId, needs, result, picked, disabled, onSearch, onQuantity }: {
  productId: string; needs: string; result?: Results; picked: Picked; disabled: boolean;
  onSearch: (q: string) => void; onQuantity: (v: InstamartVariant, n: number) => void;
}) {
  const terms = INSTAMART_TERMS[productId];
  const name = PRODUCT_MAP[productId].name.replace(/ \(.*\)/, "");
  const [draft, setDraft] = useState("");
  const [showAll, setShowAll] = useState(false);
  const isSwap = !!result && !!terms.swaps?.includes(result.query);
  const variants = result?.data?.variants ?? [];
  const similar = result?.data?.similar ?? [];
  const anyAvailable = variants.some((v) => v.available);
  const shown = showAll ? variants : variants.slice(0, 4);
  const go = (q: string) => { setShowAll(false); onSearch(q); };

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[15px] font-extrabold">{name}</h3>
        <span className="text-[12.5px] font-semibold text-muted">Recipe needs {needs}</span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {[terms.query, ...(terms.also ?? [])].map((q) => <Term key={q} label={q} active={result?.query === q} onClick={() => go(q)} />)}
        {terms.swaps && <span className="ml-1 flex items-center gap-1 text-[11.5px] font-bold text-faint"><Repeat className="size-3" /> Swap for:</span>}
        {terms.swaps?.map((q) => <Term key={q} label={q} active={result?.query === q} onClick={() => go(q)} />)}
      </div>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (draft.trim().length >= 2) go(draft.trim()); }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={80} placeholder="Search for something else" aria-label={`Search Instamart instead of ${name}`} className="h-9 min-w-0 flex-1 rounded-xl bg-cream px-3 text-[13px] ring-1 ring-line focus:outline-brand-500" />
        <Button type="submit" size="sm" variant="secondary" className="h-9" aria-label="Search"><Search className="size-4" /></Button>
      </form>

      {isSwap && <Notice tone="amber" className="mt-3">Substitute: this is {result.query}, not {name.toLowerCase()}. Taste, cost and nutrition will differ from the recipe.</Notice>}

      <div className="mt-3" aria-live="polite" aria-busy={result?.state === "loading"}>
        {!result ? (
          <p className="text-[13px] text-muted">Waiting to search…</p>
        ) : result.state === "loading" ? (
          <div className="space-y-2"><p className="text-[13px] text-muted">Searching for “{result.query}”…</p><Skeleton className="h-16 w-full" /></div>
        ) : result.state === "error" ? (
          <Notice tone="red" action={<Button size="sm" variant="secondary" onClick={() => go(result.query)}>Try again</Button>}>{result.error}</Notice>
        ) : (
          <>
            {!anyAvailable && (
              <Notice tone="amber" className="mb-2">
                {variants.length ? `“${result.query}” is out of stock at this address.` : `No results for “${result.query}” at this address.`}
                {terms.swaps ? " Try a swap above or search for something else." : " Try searching for something else."}
              </Notice>
            )}
            <VariantList variants={shown} picked={picked} disabled={disabled} onQuantity={onQuantity} />
            {variants.length > shown.length && <button onClick={() => setShowAll(true)} className="mt-2 text-[13px] font-bold text-brand-600">Show {variants.length - shown.length} more</button>}
            {similar.length > 0 && (
              <div className="mt-4">
                <p className="mb-1 text-[12px] font-bold uppercase tracking-wide text-faint">Similar items</p>
                <VariantList variants={similar.slice(0, 4)} picked={picked} disabled={disabled} onQuantity={onQuantity} />
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}

function Term({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button aria-pressed={active} onClick={onClick} className={cn("rounded-lg px-2 py-1 text-[11.5px] font-bold ring-1 transition", active ? "bg-ink text-white ring-ink" : "bg-white text-ink-2 ring-line hover:ring-ink/30")}>
      {label}
    </button>
  );
}

function VariantList({ variants, picked, disabled, onQuantity }: { variants: InstamartVariant[]; picked: Picked; disabled: boolean; onQuantity: (v: InstamartVariant, n: number) => void }) {
  return (
    <ul className="divide-y divide-line">
      {variants.map((v) => (
        <li key={v.spinId} className={cn("flex items-center gap-3 py-2.5", !v.available && "opacity-55")}>
          <Img src={v.image ?? ""} alt="" className="size-14 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1">
            {v.brand && <p className="text-[10.5px] font-bold uppercase tracking-wide text-faint">{v.brand}</p>}
            <p className="line-clamp-2 text-[13.5px] font-bold leading-snug">{v.name || "Unnamed product"}</p>
            <p className="text-[12px] text-muted">{[v.pack || "Pack size not given", v.unitPrice, v.eta].filter(Boolean).join(" · ")}</p>
            <p className="text-[13.5px] font-extrabold">
              {v.price === null ? "Price not given" : money(v.price)}
              {v.price !== null && v.mrp !== null && v.mrp > v.price && <s className="ml-1.5 text-[12px] font-semibold text-faint">{money(v.mrp)}</s>}
            </p>
          </div>
          {v.available
            ? <fieldset disabled={disabled} className="shrink-0"><QtyStepper size="sm" qty={picked[v.spinId]?.quantity ?? 0} onChange={(n) => onQuantity(v, n)} max={Math.min(v.maxQuantity ?? 20, 20)} /></fieldset>
            : <Badge tone="red">Out of stock</Badge>}
        </li>
      ))}
    </ul>
  );
}

function Confirmation({ order, mode, onAgain }: { order: Order; mode: SwiggyMode; onAgain: () => void }) {
  return (
    <div className="mx-auto max-w-md pt-8 text-center">
      <CheckCircle2 className="mx-auto size-16 text-veg" />
      <h2 className="mt-4 text-2xl font-extrabold">Checkout simulated</h2>
      <p className="mt-2 text-[14px] text-ink-2">Simulated order <b>{order.id}</b> · {order.packs} pack{order.packs > 1 ? "s" : ""} · {order.total}</p>
      {order.address && <p className="mt-1 text-[13px] text-muted">{order.address}</p>}
      <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-[13px] font-semibold text-amber-800 ring-1 ring-amber-200">
        This is a demonstration. No Instamart order was placed and no payment was taken.
        {mode === "mcp" ? " Products were read from Swiggy; the cart was never sent to Swiggy." : " The products and prices were simulated."}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Button variant="secondary" onClick={onAgain}>Shop again</Button>
        <LinkButton href="/cooksmart">Plan another meal</LinkButton>
      </div>
    </div>
  );
}

function CartPanel({ cart, busy, mode, canEdit, onRefresh, onQuantity, onCheckout }: { cart: InstamartCart | null; busy: boolean; mode: SwiggyMode; canEdit: boolean; onRefresh: () => void; onQuantity: (spinId: string, n: number) => void; onCheckout: () => void }) {
  return (
    <Card className="p-5" aria-busy={busy}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">Your demo cart</h2>
        {mode === "mock" && <button onClick={onRefresh} disabled={busy} aria-label="Refresh cart" className="grid size-8 place-items-center rounded-full bg-sand disabled:opacity-50"><RefreshCw className={cn("size-4", busy && "animate-spin")} /></button>}
      </div>
      <DemoBadge className="mt-1" text="Demo cart, not sent to Swiggy" />
      {!cart ? (
        <p className="text-[13.5px] text-muted">{busy ? "Loading your cart…" : "Your cart could not be loaded. Tap refresh to try again."}</p>
      ) : (
        <>
          {cart.address && <p className="flex items-start gap-1 text-[12px] text-muted"><MapPin className="mt-0.5 size-3.5 shrink-0" /> {cart.address}</p>}
          {[...cart.warnings, ...cart.notices].map((w) => <Notice key={w} tone="amber" className="mt-2">{w}</Notice>)}
          {cart.items.length === 0 ? (
            <p className="mt-2 text-[13.5px] text-muted">Your cart is empty.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {cart.items.map((i) => (
                <li key={i.spinId} className="flex items-center gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[13.5px] font-bold leading-snug">{i.name || "Unnamed product"}</p>
                    <p className="text-[12px] text-muted">{[i.variant, i.price === null ? "Price not given" : money(i.price)].filter(Boolean).join(" · ")}</p>
                    {!i.available && <Badge tone="red">Out of stock</Badge>}
                  </div>
                  <fieldset disabled={busy || !canEdit} className="shrink-0"><QtyStepper size="sm" qty={i.quantity} max={Math.min(i.maxQuantity ?? 20, 20)} onChange={(n) => onQuantity(i.spinId, n)} /></fieldset>
                </li>
              ))}
            </ul>
          )}
          {cart.unserviceable.length > 0 && <Notice tone="red" className="mt-2">Not deliverable to this address: {cart.unserviceable.map((i) => i.name).join(", ")}</Notice>}
          {cart.items.length > 0 && (cart.bill.length > 0 || cart.toPay) && (
            <dl className="mt-2 space-y-1.5 border-t border-line pt-3 text-[13.5px]">
              {cart.bill.map((l, i) => <div key={i} className="flex justify-between gap-3 text-ink-2"><dt>{l.label}</dt><dd className="font-semibold tabular-nums">{l.value}</dd></div>)}
              {cart.toPay && <div className="flex justify-between gap-3 border-t border-line pt-2 text-[15px] font-extrabold"><dt>{cart.toPay.label}</dt><dd className="tabular-nums">{cart.toPay.value}</dd></div>}
            </dl>
          )}
          {cart.items.length > 0 && <Button size="lg" variant="dark" className="mt-4 w-full" disabled={busy} onClick={onCheckout}>Simulate checkout{cart.toPay && ` · ${cart.toPay.value}`}</Button>}
          <p className="mt-3 flex items-start gap-1.5 text-[12px] text-muted"><Info className="mt-0.5 size-3.5 shrink-0" /> Checkout is simulated. No order is placed and no payment is taken.</p>
        </>
      )}
    </Card>
  );
}

function Notice({ tone, children, action, className }: { tone: "amber" | "red"; children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div role={tone === "red" ? "alert" : "status"} className={cn("flex items-center gap-2 rounded-xl p-3 text-[13px] font-semibold", tone === "red" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800", className)}>
      <TriangleAlert className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">{children}</span>
      {action}
    </div>
  );
}
