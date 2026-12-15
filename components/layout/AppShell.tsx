"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { NAV } from "./nav";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { InstallAppButton } from "./InstallAppButton";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/components/ui/cn";
import { SHOP } from "@/lib/format";

function isActiveRoute(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const mobileNav = NAV.filter((n) => "mobile" in n && n.mobile);
  const extraNav = NAV.filter((n) => !("mobile" in n && n.mobile));

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 md:flex">
        <Logo />
        <Link
          href="/sales?new=1"
          className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus size={18} />
          <span>New Client Bill</span>
        </Link>
        <nav className="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                )}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="pt-2">
          <InstallAppButton />
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-500">{SHOP.instagram}</span>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200/80 bg-white/90 px-4 py-2.5 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90 md:hidden">
          <Logo />
          <div className="flex items-center gap-2">
            <InstallAppButton compact />
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-6xl overflow-x-clip px-4 pb-28 pt-4 md:px-8 md:pb-10 md:pt-8">
          {children}
        </main>
      </div>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95 md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 items-end px-2 pt-1.5">
          {[mobileNav[0], mobileNav[1]].map((item) => {
            const Icon = item.icon;
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 pb-1.5 pt-1 text-[10px] font-medium",
                  active ? "text-brand-600 dark:text-brand-400" : "text-zinc-500"
                )}
              >
                <Icon size={21} />
                <span>{item.short}</span>
              </Link>
            );
          })}

          <Link href="/sales?new=1" className="-mt-6 flex flex-col items-center gap-0.5 pb-1.5" aria-label="New Bill">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/30">
              <Plus size={26} />
            </span>
            <span className="text-[10px] font-semibold text-brand-700 dark:text-brand-400">Bill</span>
          </Link>

          {(() => {
            const stockItem = mobileNav[2];
            const StockIcon = stockItem.icon;
            const active = isActiveRoute(pathname, stockItem.href);
            return (
              <Link
                href={stockItem.href}
                className={cn(
                  "flex flex-col items-center gap-0.5 pb-1.5 pt-1 text-[10px] font-medium",
                  active ? "text-brand-600 dark:text-brand-400" : "text-zinc-500"
                )}
              >
                <StockIcon size={21} />
                <span>{stockItem.short}</span>
              </Link>
            );
          })()}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={cn(
              "flex flex-col items-center gap-0.5 pb-1.5 pt-1 text-[10px] font-medium",
              extraNav.some((e) => isActiveRoute(pathname, e.href)) || isActiveRoute(pathname, mobileNav[3].href)
                ? "text-brand-600 dark:text-brand-400"
                : "text-zinc-500"
            )}
          >
            <MoreHorizontal size={21} />
            <span>More</span>
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="All Modules">
        <div className="grid grid-cols-3 gap-3 pb-2">
          {[mobileNav[3], ...extraNav].map((item) => {
            const Icon = item.icon;
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center text-xs font-medium ring-1",
                  active
                    ? "bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-900/30 dark:text-brand-300 dark:ring-brand-800"
                    : "ring-zinc-200 dark:ring-zinc-800"
                )}
              >
                <Icon size={22} />
                <span>{item.short}</span>
              </Link>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}
