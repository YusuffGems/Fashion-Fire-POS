"use client";
import { useState } from "react";
import { DataGate } from "@/components/ui/DataGate";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { cn } from "@/components/ui/cn";
import { categories, productSizeMatrix } from "@/lib/calc";
import { num, prettyDate, todayISO } from "@/lib/format";
import type { AppData } from "@/lib/types";

function MatrixCard({ data, name }: { data: AppData; name: string }) {
  const m = productSizeMatrix(data, name);
  return (
    <Card title={name} action={<span className="text-sm font-semibold text-brand-600">{num(m.total)} pcs</span>}>
      <div className="-mx-4 overflow-x-auto sm:mx-0">
        <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-zinc-100 px-3 py-2 pl-4 text-left text-[11px] font-semibold uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 sm:pl-3">Product \ Size</th>
              {m.sizes.map((s) => <th key={s} className="bg-zinc-100 px-2.5 py-2 text-center text-xs font-bold dark:bg-zinc-800">{s}</th>)}
              <th className="bg-zinc-100 px-3 py-2 text-right text-[11px] font-semibold uppercase dark:bg-zinc-800">Balance</th>
            </tr>
          </thead>
          <tbody>
            {m.rows.map((r) => (
              <tr key={r.label} className={cn(r.italic && "bg-sky-50/60 dark:bg-sky-950/20")}>
                <td className={cn("sticky left-0 border-b border-zinc-100 bg-white px-3 py-2 pl-4 dark:border-zinc-800 dark:bg-zinc-900 sm:pl-3", r.italic && "italic text-zinc-500")}>{r.label}</td>
                {r.cells.map((c, i) => (
                  <td key={i} className={cn("border-b border-zinc-100 px-2.5 py-2 text-center tabular dark:border-zinc-800", c === 0 && "text-zinc-300 dark:text-zinc-700", c < 0 && "font-bold text-red-600")}>{c === 0 ? "–" : c}</td>
                ))}
                <td className="border-b border-zinc-100 px-3 py-2 text-right font-semibold tabular dark:border-zinc-800">{num(r.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="sticky left-0 bg-brand-50 px-3 py-2 pl-4 font-semibold dark:bg-brand-900/30 sm:pl-3">TOTAL</td>
              {m.totals.map((t, i) => <td key={i} className="bg-brand-50 px-2.5 py-2 text-center font-semibold tabular dark:bg-brand-900/30">{t || "–"}</td>)}
              <td className="bg-brand-50 px-3 py-2 text-right font-bold tabular dark:bg-brand-900/30">{num(m.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

function View({ data }: { data: AppData }) {
  const cats = categories(data);
  const [sel, setSel] = useState("");
  const shown = sel ? cats.filter((c) => c.name === sel) : cats;
  const exportTables = () => shown.map((c) => {
    const m = productSizeMatrix(data, c.name);
    return { title: c.name, subtitle: `Balance pieces by size — ${prettyDate(todayISO())}`, head: ["Product", ...m.sizes, "Balance"],
      numeric: m.sizes.map((_, i) => i + 1).concat(m.sizes.length + 1),
      rows: m.rows.map((r) => [r.label, ...r.cells, r.total]), foot: ["TOTAL", ...m.totals, m.total] };
  });
  return (
    <>
      <PageHeader title="Size-wise Stock" subtitle="Pieces in stock now, by product and size" actions={<ExportButtons build={exportTables} fileName="fashion-fire-size-wise" landscape />} />
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {["", ...cats.map((c) => c.name)].map((c) => (
          <button key={c || "all"} onClick={() => setSel(c)} className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-medium ring-1 ${sel === c ? "bg-brand-600 text-white ring-brand-600" : "bg-white ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-700"}`}>{c || "All categories"}</button>
        ))}
      </div>
      <div className="space-y-4">{shown.map((c) => <MatrixCard key={c.id} data={data} name={c.name} />)}</div>
    </>
  );
}

export default function Page() {
  return <DataGate>{(d) => <View data={d} />}</DataGate>;
}
