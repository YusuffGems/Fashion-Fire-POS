// components/reports/productProfitTable.ts
import { productProfitRows } from "@/lib/calcFinance";
import { money, num, prettyDate } from "@/lib/format";
import type { AppData } from "@/lib/types";

export function productProfitTable(d: AppData, from: string, to: string, label?: string) {
  const rows = productProfitRows(d, from, to);

  const totalQty = rows.reduce((a, r) => a + r.qty, 0);
  const totalSales = rows.reduce((a, r) => a + r.sales, 0);
  const totalCost = rows.reduce((a, r) => a + r.costTotal, 0);
  const totalNetProfit = rows.reduce((a, r) => a + r.netProfit, 0);

  const rangeText =
    label ?? (from === to ? prettyDate(from) : `${prettyDate(from)} – ${prettyDate(to)}`);

  return {
    title: `Product-Wise Profit Report — ${rangeText}`,
    subtitle: "Each product's profit calculated using Cost = MRP ÷ 2",
    head: [
      "Product",
      "Category",
      "Size",
      "Qty",
      "Avg MRP",
      "Cost (MRP/2)",
      "Sell Price",
      "Total Sales",
      "Total Cost",
      "Net Profit",
    ],
    rows: rows.map((r) => [
      r.product,
      r.category,
      r.size,
      num(r.qty),
      r.mrp > 0 ? money(r.mrp) : "-",
      money(r.costPerPc),
      money(r.avgSellPrice),
      money(r.sales),
      money(r.costTotal),
      money(r.netProfit),
    ]),
    foot: [
      "GRAND TOTAL",
      "",
      "",
      num(totalQty),
      "",
      "",
      "",
      money(totalSales),
      money(totalCost),
      money(totalNetProfit),
    ],
  };
}