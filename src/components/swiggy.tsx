import { Radio } from "lucide-react";
import { cn } from "@/lib/utils";

// Wording, artwork and minimum sizes follow https://mcp.swiggy.com/builders/docs/operate/brand-guidelines/
export function PoweredByInstamart({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 p-2 text-[16px] font-semibold text-ink", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/brand/instamart.png" alt="" width={32} height={32} className="size-8" />
      Powered by Instamart
    </span>
  );
}

export function LiveBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200", className)}>
      <Radio className="size-3" /> Live from Swiggy · staging
    </span>
  );
}
