import { Flame } from "lucide-react";
import { SHOP } from "@/lib/format";

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm">
        <Flame size={20} strokeWidth={2.4} />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-[15px] font-extrabold tracking-tight">{SHOP.name}</div>
          <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Instagram {SHOP.instagram}</div>
        </div>
      )}
    </div>
  );
}
