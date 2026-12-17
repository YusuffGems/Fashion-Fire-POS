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
    numeric: [3, 4, 5, 6, 7, 8, 9],
    head: [
      "Product",
      "Category",
      "Size",
      "Avg MRP",
      "Cost (MRP/2)",
      "Sell Price",
      "Qty",
      "Total Sales",
      "Total Cost",
      "Net Profit",
    ],
    rows: rows.map((r) => [
      r.product,
      r.category,
      r.size,
      r.mrp > 0 ? money(r.mrp) : "-",
      money(r.costPerPc),
      money(r.avgSellPrice),
      num(r.qty),
      money(r.sales),
      money(r.costTotal),
      money(r.netProfit),
    ]),
    foot: [
      "GRAND TOTAL",
      "",
      "",
      "",
      "",
      "",
      num(totalQty),
      money(totalSales),
      money(totalCost),
      money(totalNetProfit),
    ],
  };
}