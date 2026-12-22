import { cn } from "@/lib/utils";

export function Logo({ compact, className, light }: { compact?: boolean; className?: string; light?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <span className="relative grid size-9 place-items-center rounded-[12px] bg-brand-500 shadow-[0_6px_14px_-6px_rgb(252_128_25/0.8)]">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden>
          <path d="M4 12.5c0 4.1 3.6 7.5 8 7.5s8-3.4 8-7.5H4Z" fill="white" />
          <path d="M8 9.5c0-1.2 1-1.6 1-3M12 9.5c0-1.2 1-1.6 1-3M16 9.5c0-1.2 1-1.6 1-3" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="leading-none">
          <span className={cn("block text-[15px] font-extrabold tracking-tight", light ? "text-white" : "text-ink")}>Campus Food</span>
          <span className={cn("block text-[11px] font-bold uppercase tracking-[0.14em]", light ? "text-white/70" : "text-brand-600")}>Companion</span>
        </span>
      )}
    </span>
  );
}
