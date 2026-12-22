"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, BadgeCheck, Building2, Check, ChefHat, ChevronLeft, LayoutDashboard, MapPin, Phone, ShieldCheck, ShoppingBasket, Soup, Store, Users, Wallet } from "lucide-react";
import { CAMPUS, HOSTELS, OTHER_CAMPUSES } from "@/data/catalog";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/logo";
import { Button, DemoBadge, Img } from "@/components/ui";

type Step = "campus" | "auth" | "hostel";

export default function Landing() {
  const router = useRouter();
  const session = useStore((s) => s.session);
  const setSession = useStore((s) => s.setSession);
  const [step, setStep] = useState<Step>("campus");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [hostel, setHostel] = useState(session.hostel);

  const finish = () => {
    setSession({ onboarded: true, hostel, campusId: CAMPUS.id });
    router.push("/home");
  };

  const verifyOtp = () => {
    if (otp !== "1234") return setOtpError("Incorrect code. Use the demo OTP 1234.");
    setSession({ name: name.trim() || "Student", guest: false });
    setStep("hostel");
  };

  return (
    <div className="min-h-dvh bg-cream">
      {/* Top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <Link href="/partner" className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-ink-2 hover:bg-sand sm:inline-flex sm:items-center sm:gap-1.5">
            <Store className="size-4" /> For food partners
          </Link>
          <Link href="/admin" className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-ink-2 hover:bg-sand sm:inline-flex sm:items-center sm:gap-1.5">
            <LayoutDashboard className="size-4" /> Pilot ops
          </Link>
          {session.onboarded && (
            <Link href="/home" className="rounded-xl bg-ink px-3.5 py-2 text-sm font-semibold text-white">Open app</Link>
          )}
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-start gap-10 px-5 pb-16 pt-4 lg:grid-cols-[1.1fr_1fr] lg:pt-10">
        {/* Hero copy */}
        <div>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 ring-1 ring-brand-100">A Swiggy campus concept</span>
            <DemoBadge text="Prototype · demo data" />
          </div>
          <h1 className="text-[40px] font-extrabold leading-[1.05] tracking-tight text-ink sm:text-[56px]">
            Your Food.<br />Your Budget.<br /><span className="text-brand-500">Your Choice.</span>
          </h1>
          <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-ink-2">
            Top up your mess thali with a <b>₹35 bowl of home-style dal</b> from a verified local cook, or let <b>CookSmart</b> plan a high-protein meal you can make in 10 minutes on your hostel induction.
          </p>

          <div className="mt-8 grid max-w-lg grid-cols-2 gap-3">
            <Feature icon={<Soup className="size-5" />} title="Complete My Meal" text="Single portions from ₹22" />
            <Feature icon={<ChefHat className="size-5" />} title="CookSmart" text="Recipes that fit your ₹ & stove" />
            <Feature icon={<ShieldCheck className="size-5" />} title="Verified cooks" text="Hygiene-audited home kitchens" />
            <Feature icon={<MapPin className="size-5" />} title="Hostel pickup" text="Grouped drops, zero delivery fee" />
          </div>

          <div className="relative mt-10 hidden h-56 max-w-lg lg:block">
            <Img src="/images/food/bengali-thali.jpg" alt="Thali" className="absolute left-0 top-4 h-48 w-64 rotate-[-4deg] rounded-3xl shadow-lift ring-4 ring-white" />
            <Img src="/images/food/paneer-bhurji.jpg" alt="Paneer" className="absolute left-52 top-0 h-40 w-48 rotate-[5deg] rounded-3xl shadow-lift ring-4 ring-white" />
            <Img src="/images/food/sprouts-chaat.jpg" alt="Sprouts" className="absolute left-[340px] top-20 h-32 w-36 rotate-[-3deg] rounded-3xl shadow-lift ring-4 ring-white" />
          </div>
        </div>

        {/* Onboarding card */}
        <div className="rounded-[28px] bg-white p-6 shadow-lift ring-1 ring-line sm:p-8">
          <Steps step={step} />

          {step === "campus" && (
            <div className="animate-pop">
              <h2 className="text-2xl font-extrabold tracking-tight">Choose your campus</h2>
              <p className="mt-1 text-sm text-muted">We&apos;re piloting with one campus first.</p>
              <button className="mt-5 flex w-full items-center gap-4 rounded-2xl bg-brand-50 p-4 text-left ring-2 ring-brand-500" aria-pressed="true">
                <span className="grid size-12 place-items-center rounded-xl bg-brand-500 text-white"><Building2 className="size-6" /></span>
                <span className="flex-1">
                  <span className="block font-extrabold text-ink">{CAMPUS.name}</span>
                  <span className="block text-[13px] text-muted">{CAMPUS.city} · {CAMPUS.students}</span>
                </span>
                <span className="grid size-6 place-items-center rounded-full bg-brand-500 text-white"><Check className="size-4" strokeWidth={3} /></span>
              </button>
              <div className="mt-3 space-y-2">
                {OTHER_CAMPUSES.map((c) => (
                  <div key={c.id} className="flex items-center gap-4 rounded-2xl p-3 ring-1 ring-line">
                    <span className="grid size-10 place-items-center rounded-xl bg-sand text-faint"><Building2 className="size-5" /></span>
                    <span className="flex-1 text-sm font-semibold text-faint">{c.name}<span className="block text-xs font-normal">{c.city}</span></span>
                    <span className="rounded-full bg-sand px-2.5 py-1 text-[11px] font-bold text-muted">Coming soon</span>
                  </div>
                ))}
              </div>
              <Button size="lg" className="mt-6 w-full" onClick={() => setStep("auth")}>Continue with {CAMPUS.name} <ArrowRight className="size-4" /></Button>
            </div>
          )}

          {step === "auth" && (
            <div className="animate-pop">
              <BackBtn onClick={() => setStep("campus")} />
              <h2 className="text-2xl font-extrabold tracking-tight">Sign in</h2>
              <p className="mt-1 text-sm text-muted">Use your phone number, or explore as a guest.</p>
              <label className="mt-5 block text-xs font-bold uppercase tracking-wide text-muted" htmlFor="name">Your name</label>
              <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ananya" className="mt-1.5 h-12 w-full rounded-xl bg-cream px-4 text-[15px] font-semibold outline-none ring-1 ring-line focus:ring-2 focus:ring-brand-400" />
              <label className="mt-4 block text-xs font-bold uppercase tracking-wide text-muted" htmlFor="phone">Phone number</label>
              <div className="mt-1.5 flex h-12 items-center rounded-xl bg-cream ring-1 ring-line focus-within:ring-2 focus-within:ring-brand-400">
                <span className="flex items-center gap-1.5 border-r border-line px-3 text-sm font-semibold text-muted"><Phone className="size-4" /> +91</span>
                <input id="phone" inputMode="numeric" value={phone} onChange={(e) => { setPhone(e.target.value.replace(/\D/g, "").slice(0, 10)); setOtpSent(false); }} placeholder="10-digit mobile" className="h-full flex-1 bg-transparent px-3 text-[15px] font-semibold tracking-wide outline-none" />
              </div>
              {!otpSent ? (
                <Button size="lg" className="mt-5 w-full" disabled={phone.length !== 10 || !name.trim()} onClick={() => { setOtpSent(true); setOtpError(""); }}>Send OTP</Button>
              ) : (
                <div className="animate-pop mt-4 rounded-2xl bg-cream p-4 ring-1 ring-line">
                  <p className="text-sm text-ink-2">Enter the code sent to +91 {phone}. <span className="font-bold text-amber-700">Demo OTP: 1234</span> (no SMS is sent)</p>
                  <div className="mt-3 flex gap-2">
                    <input inputMode="numeric" aria-label="OTP" value={otp} onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 4)); setOtpError(""); }} placeholder="• • • •" className="h-12 w-32 rounded-xl bg-white px-4 text-center text-lg font-extrabold tracking-[0.4em] outline-none ring-1 ring-line focus:ring-2 focus:ring-brand-400" />
                    <Button size="lg" className="flex-1" disabled={otp.length !== 4} onClick={verifyOtp}>Verify</Button>
                  </div>
                  {otpError && <p className="mt-2 text-[13px] font-semibold text-nonveg">{otpError}</p>}
                </div>
              )}
              <div className="my-5 flex items-center gap-3 text-xs font-semibold text-faint"><span className="h-px flex-1 bg-line" /> OR <span className="h-px flex-1 bg-line" /></div>
              <Button variant="secondary" size="lg" className="w-full" onClick={() => { setSession({ guest: true, name: "" }); setStep("hostel"); }}>
                <Users className="size-4" /> Continue as guest
              </Button>
            </div>
          )}

          {step === "hostel" && (
            <div className="animate-pop">
              <BackBtn onClick={() => setStep("auth")} />
              <h2 className="text-2xl font-extrabold tracking-tight">Where do you stay?</h2>
              <p className="mt-1 text-sm text-muted">We&apos;ll match you to the nearest grouped pickup point.</p>
              <div className="mt-5 grid max-h-[300px] grid-cols-2 gap-2 overflow-y-auto pr-1">
                {HOSTELS.map((h) => (
                  <button key={h} onClick={() => setHostel(h)} className={cn("rounded-xl px-3 py-3 text-left text-[13px] font-semibold ring-1 transition", hostel === h ? "bg-ink text-white ring-ink" : "bg-white text-ink-2 ring-line hover:ring-ink/30")}>
                    {h}
                  </button>
                ))}
              </div>
              <Button size="lg" className="mt-6 w-full" onClick={finish}>Start exploring <ArrowRight className="size-4" /></Button>
            </div>
          )}
        </div>
      </section>

      {/* Ecosystem strip */}
      <section className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-12 md:grid-cols-3">
          <Eco icon={<Wallet className="size-5" />} title="For students" text="Spend ₹35–75 to complete a mess meal instead of ₹250+ on a full restaurant order." href="/home" cta="Open student app" />
          <Eco icon={<Store className="size-5" />} title="For local cooks" text="Accept orders, manage portions and batch-cook for hostel drops — no delivery fleet needed." href="/partner" cta="Partner dashboard" />
          <Eco icon={<BadgeCheck className="size-5" />} title="For Swiggy pilot ops" text="Track adoption, repeat rate, pickup success and partner performance per campus." href="/admin" cta="Ops dashboard" />
        </div>
        <p className="mx-auto max-w-6xl px-5 pb-10 text-xs leading-relaxed text-faint">
          <ShoppingBasket className="mr-1 inline size-3.5" />
          Prototype for Swiggy Food for Thought 2.0. Swiggy and Instamart are referenced conceptually only — there is no live connection. All partners, prices, orders, grocery products and analytics are demonstration data, and no real order or payment is ever placed.
        </p>
      </section>
    </div>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-line/70">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">{icon}</span>
      <span>
        <span className="block text-sm font-bold text-ink">{title}</span>
        <span className="block text-xs text-muted">{text}</span>
      </span>
    </div>
  );
}

function Eco({ icon, title, text, href, cta }: { icon: React.ReactNode; title: string; text: string; href: string; cta: string }) {
  return (
    <div>
      <span className="grid size-10 place-items-center rounded-xl bg-ink text-white">{icon}</span>
      <h3 className="mt-3 font-extrabold">{title}</h3>
      <p className="mt-1 text-sm text-muted">{text}</p>
      <Link href={href} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-brand-600 hover:gap-2 transition-all">{cta} <ArrowRight className="size-4" /></Link>
    </div>
  );
}

function Steps({ step }: { step: Step }) {
  const order: Step[] = ["campus", "auth", "hostel"];
  const i = order.indexOf(step);
  return (
    <div className="mb-6 flex gap-1.5" aria-label={`Step ${i + 1} of 3`}>
      {order.map((s, idx) => (
        <span key={s} className={cn("h-1.5 flex-1 rounded-full transition", idx <= i ? "bg-brand-500" : "bg-sand")} />
      ))}
    </div>
  );
}

function BackBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="-ml-1 mb-3 inline-flex items-center gap-0.5 text-sm font-semibold text-muted hover:text-ink">
      <ChevronLeft className="size-4" /> Back
    </button>
  );
}
