"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addMonths, prettyMonth } from "@/lib/format";

/** ‹ Oct-2026 › with a native month picker in the middle. */
export function MonthPicker({ value, onChange, label }: { value: string; onChange: (ym: string) => void; label?: string }) {
  return (
    <div className="flex items-center gap-1">
      <button className="grid h-10 w-10 place-items-center rounded-xl ring-1 ring-zinc-200 dark:ring-zinc-700" onClick={() => onChange(addMonths(value, -1))} aria-label="Previous"><ChevronLeft size={18} /></button>
      <label className="relative grid h-10 min-w-[140px] place-items-center rounded-xl bg-brand-50 px-3 text-sm font-semibold text-brand-700 ring-1 ring-brand-200 dark:bg-brand-900/30 dark:text-brand-300 dark:ring-brand-800">
        {label ?? prettyMonth(value)}
        <input type="month" value={value} onChange={(e) => e.target.value && onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Choose month" />
      </label>
      <button className="grid h-10 w-10 place-items-center rounded-xl ring-1 ring-zinc-200 dark:ring-zinc-700" onClick={() => onChange(addMonths(value, 1))} aria-label="Next"><ChevronRight size={18} /></button>
    </div>
  );
}
