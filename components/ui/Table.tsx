import { cn } from "./cn";
import type { ReactNode } from "react";

export interface Col<T> { key: string; label: string; render: (row: T) => ReactNode; num?: boolean; className?: string }

/** Scrollable table with sticky header; first column sticky on phones. */
export function Table<T>({ cols, rows, foot, rowKey, dense }: { cols: Col<T>[]; rows: T[]; foot?: ReactNode[]; rowKey: (r: T, i: number) => string | number; dense?: boolean }) {
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            {cols.map((c, i) => (
              <th key={c.key} className={cn("sticky top-0 z-10 bg-zinc-100 px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
                c.num && "text-right", i === 0 && "left-0 z-20 pl-4 sm:pl-3")}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={rowKey(r, ri)} className="group">
              {cols.map((c, i) => (
                <td key={c.key} className={cn("border-b border-zinc-100 px-3 dark:border-zinc-800", dense ? "py-1.5" : "py-2.5",
                  c.num && "text-right tabular", i === 0 && "sticky left-0 bg-white pl-4 group-hover:bg-zinc-50 dark:bg-zinc-900 dark:group-hover:bg-zinc-800/60 sm:pl-3", c.className)}>{c.render(r)}</td>
              ))}
            </tr>
          ))}
        </tbody>
        {foot && (
          <tfoot>
            <tr>
              {foot.map((f, i) => (
                <td key={i} className={cn("bg-brand-50 px-3 py-2.5 font-semibold dark:bg-brand-900/30", cols[i]?.num && "text-right tabular", i === 0 && "sticky left-0 pl-4 sm:pl-3")}>{f}</td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
