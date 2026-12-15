import { cn } from "./cn";
import type { ReactNode } from "react";

export function Card({ title, action, children, className, pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cn("min-w-0 rounded-2xl bg-white ring-1 ring-zinc-200/80 shadow-sm dark:bg-zinc-900 dark:ring-zinc-800", className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-2 px-4 pt-4">
          <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
          {action}
        </header>
      )}
      <div className={cn(pad && "p-4")}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, hint, tone = "default" }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "default" | "brand" | "good" | "bad" }) {
  return (
    <div className="rounded-2xl bg-white p-3.5 ring-1 ring-zinc-200/80 shadow-sm dark:bg-zinc-900 dark:ring-zinc-800">
      <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</div>
      <div className={cn("mt-1 text-xl font-bold tabular sm:text-2xl",
        tone === "brand" && "text-brand-600 dark:text-brand-400",
        tone === "good" && "text-emerald-600 dark:text-emerald-400",
        tone === "bad" && "text-red-600 dark:text-red-400")}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{hint}</div>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center dark:border-zinc-700">
      <div className="font-medium">{title}</div>
      {children && <div className="mt-1 text-sm text-zinc-500">{children}</div>}
    </div>
  );
}

export function Badge({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "good" | "bad" | "brand" }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
      tone === "default" && "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
      tone === "good" && "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
      tone === "bad" && "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
      tone === "brand" && "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300")}>{children}</span>
  );
}
