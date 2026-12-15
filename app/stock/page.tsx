"use client";
import { AlertTriangle, PackagePlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { DataGate } from "@/components/ui/DataGate";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge, Card, Empty, Stat } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { Tabs } from "@/components/ui/Tabs";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { useToast } from "@/components/ui/Toast";
import { StockForm } from "@/components/stock/StockForm";
import { api, useData } from "@/lib/api";
import { categories, LOW_STOCK_THRESHOLD, stockLines, type StockLine } from "@/lib/calc";
import { money, num, prettyDate, todayISO } from "@/lib/format";
import type { AppData, StockItem, WithId } from "@/lib/types";

function StockPage({ data }: { data: AppData }) {
  const params = useSearchParams();
  const router = useRouter();
  const { refresh } = useData();
  const toast = useToast();
  const [tab, setTab] = useState<"balance" | "entries">("balance");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [lowOnly, setLowOnly] = useState(params.get("low") === "1");
  const [edit, setEdit] = useState<WithId<StockItem> | null>(null);
  const [restockPrefill, setRestockPrefill] = useState<StockItem | null>(null);

  const open = params.get("new") === "1" || !!edit || !!restockPrefill;
  const close = () => {
    setEdit(null);
    setRestockPrefill(null);
    router.replace("/stock");
  };

  const allLines = useMemo(() => stockLines(data), [data]);
  const lowStockItems = useMemo(() => allLines.filter((l) => l.balance < LOW_STOCK_THRESHOLD), [allLines]);

  const lines = useMemo(
    () =>
      allLines.filter(
        (l) =>
          (!cat || l.category === cat) &&
          (!lowOnly || l.balance < LOW_STOCK_THRESHOLD) &&
          (!q || `${l.category} ${l.product} ${l.size} ${l.sleeve}`.toLowerCase().includes(q.toLowerCase()))
      ),
    [allLines, cat, q, lowOnly]
  );

  const entries = useMemo(
    () =>
      data.stock
        .filter(
          (s) =>
            (!cat || s.category === cat) &&
            (!q || `${s.category} ${s.product} ${s.size}`.toLowerCase().includes(q.toLowerCase()))
        )
        .sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.id - a.id),
    [data, cat, q]
  );

  const tot = lines.reduce(
    (a, l) => ({ i: a.i + l.inQty, s: a.s + l.sold, b: a.b + l.balance, v: a.v + l.costValue }),
    { i: 0, s: 0, b: 0, v: 0 }
  );

  function triggerRestock(line: StockLine) {
    setRestockPrefill({
      date: todayISO(),
      category: line.category,
      product: line.product,
      size: line.size,
      sleeve: line.sleeve,
      colour: "",
      qty: 10,
      purchasePrice: Math.round(line.avgCost),
      salePrice: line.salePrice,
      remarks: "Restock",
    });
  }

  async function del(id: number) {
    if (!confirm("Delete this stock entry?")) return;
    try {
      await api.remove("stock", id);
      await refresh();
      toast("Deleted");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  const exportTables = () => [
    {
      title: `Stock Dashboard${cat ? ` — ${cat}` : ""}`,
      subtitle: `As on ${prettyDate(todayISO())} (Low stock threshold: < ${LOW_STOCK_THRESHOLD} pcs)`,
      head: ["Category", "Product", "Size", "Sleeve", "In", "Sold", "Balance", "Avg Cost", "MRP Options", "Status"],
      numeric: [4, 5, 6, 7],
      rows: lines.map((l) => [
        l.category,
        l.product,
        l.size,
        l.sleeve,
        l.inQty,
        l.sold,
        l.balance,
        money(l.avgCost),
        l.salePrices.length ? l.salePrices.map((p) => money(p)).join(", ") : money(l.salePrice),
        l.balance < LOW_STOCK_THRESHOLD ? "LOW STOCK (<10)" : "OK",
      ]),
      foot: ["TOTAL", "", "", "", tot.i, tot.s, tot.b, "", "", ""],
    },
  ];

  return (
    <>
      <PageHeader
        title="Stock Dashboard"
        subtitle={`Live inventory · Products below ${LOW_STOCK_THRESHOLD} pcs highlighted for restock`}
        actions={
          <>
            <ExportButtons build={exportTables} fileName="fashion-fire-stock" landscape />
            <Button size="sm" onClick={() => router.push("/stock?new=1")}>
              <Plus size={16} />
              Add Stock
            </Button>
          </>
        }
      />

      {lowStockItems.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500 text-white">
              <AlertTriangle size={18} />
            </span>
            <div>
              <div className="text-sm font-bold">
                Restock Alert: {lowStockItems.length} item{lowStockItems.length > 1 ? "s" : ""} below {LOW_STOCK_THRESHOLD} pcs
              </div>
              <div className="text-xs opacity-80">
                Highlighted in amber/red below so you can reorder before stock runs out.
              </div>
            </div>
          </div>
          <Button
            size="sm"
            variant={lowOnly ? "primary" : "secondary"}
            onClick={() => setLowOnly((v) => !v)}
          >
            {lowOnly ? "Showing Low Stock (<10)" : `Filter Low Stock (${lowStockItems.length})`}
          </Button>
        </div>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total Stock In" value={num(tot.i)} />
        <Stat label="Total Sold" value={num(tot.s)} />
        <Stat label="Available Balance" value={num(tot.b)} tone="brand" />
        <Stat
          label={`Low Stock (<${LOW_STOCK_THRESHOLD})`}
          value={num(lowStockItems.length)}
          tone={lowStockItems.length > 0 ? "bad" : "good"}
          hint="Needs owner restock"
        />
      </div>

      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {["", ...categories(data).map((c) => c.name)].map((c) => (
          <button
            key={c || "all"}
            onClick={() => setCat(c)}
            className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-medium ring-1 ${
              cat === c
                ? "bg-brand-600 text-white ring-brand-600"
                : "bg-white ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-700"
            }`}
          >
            {c || "All Categories"}
          </button>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input
            className="pl-9"
            placeholder="Search product, category, size…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-medium ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-700">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(e) => setLowOnly(e.target.checked)}
            className="h-4 w-4 accent-brand-600"
          />
          Below {LOW_STOCK_THRESHOLD} pcs only
        </label>
      </div>

      <div className="mb-3">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "balance", label: `Live Stock Balance (${lines.length})` },
            { value: "entries", label: `Purchase Entries (${entries.length})` },
          ]}
        />
      </div>

      {tab === "balance" ? (
        lines.length === 0 ? (
          <Empty title="No matching stock items" />
        ) : (
          <Card pad={false}>
            <div className="p-4">
              <div className="-mx-4 overflow-x-auto sm:mx-0">
                <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
                  <thead>
                    <tr>
                      <th className="sticky left-0 top-0 z-20 bg-zinc-100 px-3 py-2.5 pl-4 text-left text-[11px] font-semibold uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 sm:pl-3">
                        Product / Category
                      </th>
                      <th className="sticky top-0 z-10 bg-zinc-100 px-3 py-2.5 text-left text-[11px] font-semibold uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        Size
                      </th>
                      <th className="sticky top-0 z-10 bg-zinc-100 px-3 py-2.5 text-right text-[11px] font-semibold uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        Buy / MRP(s)
                      </th>
                      <th className="sticky top-0 z-10 bg-zinc-100 px-3 py-2.5 text-right text-[11px] font-semibold uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        In / Sold
                      </th>
                      <th className="sticky top-0 z-10 bg-zinc-100 px-3 py-2.5 text-right text-[11px] font-semibold uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        Balance
                      </th>
                      <th className="sticky top-0 z-10 bg-zinc-100 px-3 py-2.5 text-right text-[11px] font-semibold uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((r) => {
                      const isCritical = r.balance <= 2;
                      const isLow = r.balance < LOW_STOCK_THRESHOLD;
                      const rowBg = isCritical
                        ? "bg-red-50/85 dark:bg-red-950/30"
                        : isLow
                        ? "bg-amber-50/85 dark:bg-amber-950/25"
                        : "";
                      return (
                        <tr key={r.key} className={rowBg}>
                          <td
                            className={`sticky left-0 border-b border-zinc-100 px-3 py-2.5 pl-4 dark:border-zinc-800 sm:pl-3 ${
                              isCritical
                                ? "bg-red-50 dark:bg-red-950/50"
                                : isLow
                                ? "bg-amber-50 dark:bg-amber-950/40"
                                : "bg-white dark:bg-zinc-900"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-semibold">
                              <span>{r.product}</span>
                              {isLow && (
                                <span
                                  className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                    isCritical
                                      ? "bg-red-600 text-white"
                                      : "bg-amber-500 text-white"
                                  }`}
                                >
                                  <AlertTriangle size={10} /> Restock
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-zinc-500">{r.category}</div>
                          </td>
                          <td className="border-b border-zinc-100 px-3 py-2.5 dark:border-zinc-800">
                            <span className="font-semibold">{r.size}</span>
                            {r.sleeve && (
                              <span className="ml-1 text-xs text-zinc-500">{r.sleeve.replace(" Sleeve", "")}</span>
                            )}
                          </td>
                          <td className="border-b border-zinc-100 px-3 py-2.5 text-right tabular text-xs dark:border-zinc-800">
                            <div className="text-zinc-500">Buy: {money(r.avgCost)}</div>
                            <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                              MRP:{" "}
                              {r.salePrices.length > 0
                                ? r.salePrices.map((p) => money(p)).join(" / ")
                                : money(r.salePrice)}
                            </div>
                          </td>
                          <td className="border-b border-zinc-100 px-3 py-2.5 text-right tabular text-xs dark:border-zinc-800">
                            <div>In: {num(r.inQty)}</div>
                            <div className="text-zinc-500">Sold: {num(r.sold)}</div>
                          </td>
                          <td className="border-b border-zinc-100 px-3 py-2.5 text-right tabular dark:border-zinc-800">
                            <Badge tone={isCritical ? "bad" : isLow ? "brand" : "good"}>
                              {num(r.balance)} pcs
                            </Badge>
                          </td>
                          <td className="border-b border-zinc-100 px-3 py-2.5 text-right dark:border-zinc-800">
                            <button
                              type="button"
                              onClick={() => triggerRestock(r)}
                              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                                isLow
                                  ? "bg-brand-600 text-white hover:bg-brand-700"
                                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200"
                              }`}
                            >
                              <PackagePlus size={14} /> Restock
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td className="sticky left-0 bg-brand-50 px-3 py-2.5 pl-4 font-bold dark:bg-brand-900/30 sm:pl-3">
                        TOTAL
                      </td>
                      <td className="bg-brand-50 px-3 py-2.5 dark:bg-brand-900/30" />
                      <td className="bg-brand-50 px-3 py-2.5 dark:bg-brand-900/30" />
                      <td className="bg-brand-50 px-3 py-2.5 text-right text-xs font-semibold tabular dark:bg-brand-900/30">
                        {num(tot.i)} / {num(tot.s)}
                      </td>
                      <td className="bg-brand-50 px-3 py-2.5 text-right font-bold tabular dark:bg-brand-900/30">
                        {num(tot.b)} pcs
                      </td>
                      <td className="bg-brand-50 px-3 py-2.5 text-right text-xs font-semibold tabular dark:bg-brand-900/30">
                        {money(tot.v)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </Card>
        )
      ) : entries.length === 0 ? (
        <Empty title="No stock entries" />
      ) : (
        <div className="space-y-2">
          {entries.map((s) => (
            <Card key={s.id} pad={false}>
              <div className="flex items-center justify-between gap-2 p-3.5">
                <div className="min-w-0">
                  <div className="font-semibold">
                    {s.product} · {s.size}
                    {s.sleeve ? ` · ${s.sleeve}` : ""}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-500">
                    {s.category} · {prettyDate(s.date)} · {s.qty} pcs · Buy: <b>{money(s.purchasePrice)}</b> · MRP:{" "}
                    <b>{money(s.salePrice)}</b>
                    {s.colour ? ` · ${s.colour}` : ""}
                  </div>
                  {s.remarks && <div className="text-xs text-brand-600">{s.remarks}</div>}
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => setEdit(s)}
                    className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    aria-label="Edit"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => del(s.id)}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                    aria-label="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {open && (
        <StockForm
          data={data}
          open={open}
          onClose={close}
          edit={edit ?? (restockPrefill ? ({ ...restockPrefill, id: 0 } as WithId<StockItem>) : null)}
        />
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <DataGate>{(d) => <StockPage data={d} />}</DataGate>
    </Suspense>
  );
}
