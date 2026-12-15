"use client";
import { cn } from "./cn";

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { value: T; label: string }[] }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl bg-zinc-100 p-1 dark:bg-zinc-900 dark:ring-1 dark:ring-zinc-800">
      {tabs.map((t) => (
        <button key={t.value} onClick={() => onChange(t.value)}
          className={cn("flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition",
            value === t.value ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white" : "text-zinc-600 dark:text-zinc-400")}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
