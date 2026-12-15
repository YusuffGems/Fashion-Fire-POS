// Builds dedicated Sales and Profit report tables (Daily, Weekly, Monthly, Custom Range) for screen, PDF, Excel, and Share.
import { customDateRows, dailyRows, monthlyRows, sumMetrics, weeklyRows, type Metrics } from "@/lib/calc";
import { dayName, fyLabel, money, num, prettyDate, prettyMonth } from "@/lib/format";
import type { Table } from "@/lib/export";
import type { AppData } from "@/lib/types";

export type ReportMode = "combined" | "sales" | "profit";

const combinedCols = (m: Metrics, full: boolean) =>
  full
    ? [
        num(m.pcs),
        money(m.sales),
        money(m.cash),
        money(m.gpay),
        money(m.card),
        money(m.credit),
        money(m.grossProfit),
        money(m.expenses),
        money(m.netProfit),
      ]
    : [num(m.pcs), money(m.sales), money(m.cash), money(m.gpay + m.card), money(m.grossProfit), money(m.expenses), money(m.netProfit)];

const salesCols = (m: Metrics) => [
  num(m.billsCount),
  num(m.pcs),
  money(m.sales),
  money(m.cash),
  money(m.gpay),
  money(m.card),
  money(m.credit),
];

const profitCols = (m: Metrics) => {
  const margin = m.sales > 0 ? `${Math.round((m.netProfit / m.sales) * 100)}%` : "0%";
  return [
    num(m.pcs),
    money(m.sales),
    money(m.grossProfit),
    money(m.expenses),
    money(m.netProfit),
    margin,
  ];
};

const combinedFullHead = ["Pcs", "Sales", "Cash", "GPay/UPI", "Card", "Credit", "Gross Profit", "Expenses", "Net Profit"];
const combinedShortHead = ["Pcs", "Sales", "Cash", "GPay/Card", "Gross Profit", "Expenses", "Net Profit"];
const salesHead = ["Bills", "Pcs", "Total Sales", "Cash", "GPay/UPI", "Card", "Credit"];
const profitHead = ["Pcs", "Total Sales", "Gross Profit", "Expenses", "Net Profit", "Margin %"];

export function dailyTable(d: AppData, ym: string, mode: ReportMode = "combined"): Table {
  const rows = dailyRows(d, ym);
  const tot = sumMetrics(rows);
  if (mode === "sales") {
    return {
      title: `Daily Sales Report — ${prettyMonth(ym)}`,
      subtitle: "Day-by-day sales breakdown by Cash, GPay/UPI, Card & Credit",
      head: ["Date", "Day", ...salesHead],
      numeric: [2, 3, 4, 5, 6, 7, 8],
      rows: rows.map((r) => [prettyDate(r.date), dayName(r.date), ...salesCols(r)]),
      foot: ["GRAND TOTAL", "", ...salesCols(tot)],
    };
  }
  if (mode === "profit") {
    return {
      title: `Daily Profit Report — ${prettyMonth(ym)}`,
      subtitle: "Day-by-day Gross Profit, Shop Expenses & Net Profit",
      head: ["Date", "Day", ...profitHead],
      numeric: [2, 3, 4, 5, 6, 7],
      rows: rows.map((r) => [prettyDate(r.date), dayName(r.date), ...profitCols(r)]),
      foot: ["GRAND TOTAL", "", ...profitCols(tot)],
    };
  }
  return {
    title: `Day-wise Sales & Profit Report — ${prettyMonth(ym)}`,
    head: ["Date", "Day", ...combinedFullHead],
    numeric: [2, 3, 4, 5, 6, 7, 8, 9, 10],
    rows: rows.map((r) => [prettyDate(r.date), dayName(r.date), ...combinedCols(r, true)]),
    foot: ["GRAND TOTAL", "", ...combinedCols(tot, true)],
  };
}

export function weeklyTable(d: AppData, ym: string, mode: ReportMode = "combined"): Table {
  const rows = weeklyRows(d, ym);
  const tot = sumMetrics(rows);
  if (mode === "sales") {
    return {
      title: `Weekly Sales Report — ${prettyMonth(ym)}`,
      subtitle: "Mon–Sun weekly sales summary",
      head: ["Week", "From", "To", ...salesHead],
      numeric: [3, 4, 5, 6, 7, 8, 9],
      rows: rows.map((r) => [`Week ${r.week}`, prettyDate(r.from), prettyDate(r.to), ...salesCols(r)]),
      foot: ["GRAND TOTAL", "", "", ...salesCols(tot)],
    };
  }
  if (mode === "profit") {
    return {
      title: `Weekly Profit Report — ${prettyMonth(ym)}`,
      subtitle: "Mon–Sun weekly gross profit, expenses & net profit",
      head: ["Week", "From", "To", ...profitHead],
      numeric: [3, 4, 5, 6, 7, 8],
      rows: rows.map((r) => [`Week ${r.week}`, prettyDate(r.from), prettyDate(r.to), ...profitCols(r)]),
      foot: ["GRAND TOTAL", "", "", ...profitCols(tot)],
    };
  }
  return {
    title: `Week-wise Sales & Profit Report — ${prettyMonth(ym)}`,
    subtitle: "Mon–Sun weeks inside the month; grand total = whole month",
    head: ["Week", "From", "To", ...combinedShortHead],
    numeric: [3, 4, 5, 6, 7, 8, 9],
    rows: rows.map((r) => [`Week ${r.week}`, prettyDate(r.from), prettyDate(r.to), ...combinedCols(r, false)]),
    foot: ["GRAND TOTAL", "", "", ...combinedCols(tot, false)],
  };
}

export function monthlyTable(d: AppData, ym: string, mode: ReportMode = "combined"): Table {
  const rows = monthlyRows(d, ym);
  const tot = sumMetrics(rows);
  if (mode === "sales") {
    return {
      title: `Monthly Sales Report — ${fyLabel(ym)}`,
      subtitle: "Financial year April–March monthly sales breakdown",
      head: ["Month", ...salesHead],
      numeric: [1, 2, 3, 4, 5, 6, 7],
      rows: rows.map((r) => [prettyMonth(r.month), ...salesCols(r)]),
      foot: ["GRAND TOTAL", ...salesCols(tot)],
    };
  }
  if (mode === "profit") {
    return {
      title: `Monthly Profit Report — ${fyLabel(ym)}`,
      subtitle: "Financial year April–March monthly profit & margin",
      head: ["Month", ...profitHead],
      numeric: [1, 2, 3, 4, 5, 6],
      rows: rows.map((r) => [prettyMonth(r.month), ...profitCols(r)]),
      foot: ["GRAND TOTAL", ...profitCols(tot)],
    };
  }
  return {
    title: `Month-wise Sales & Profit Report — ${fyLabel(ym)}`,
    subtitle: "Financial year April–March",
    head: ["Month", ...combinedShortHead],
    numeric: [1, 2, 3, 4, 5, 6, 7],
    rows: rows.map((r) => [prettyMonth(r.month), ...combinedCols(r, false)]),
    foot: ["GRAND TOTAL", ...combinedCols(tot, false)],
  };
}

export function customTable(d: AppData, from: string, to: string, mode: ReportMode = "combined"): Table {
  const rows = customDateRows(d, from, to);
  const tot = sumMetrics(rows);
  if (mode === "sales") {
    return {
      title: `Custom Sales Report (${prettyDate(from)} to ${prettyDate(to)})`,
      subtitle: "Custom date range sales by payment mode",
      head: ["Date", "Day", ...salesHead],
      numeric: [2, 3, 4, 5, 6, 7, 8],
      rows: rows.map((r) => [prettyDate(r.date), dayName(r.date), ...salesCols(r)]),
      foot: ["GRAND TOTAL", "", ...salesCols(tot)],
    };
  }
  if (mode === "profit") {
    return {
      title: `Custom Profit Report (${prettyDate(from)} to ${prettyDate(to)})`,
      subtitle: "Custom date range gross profit, expenses & net profit",
      head: ["Date", "Day", ...profitHead],
      numeric: [2, 3, 4, 5, 6, 7],
      rows: rows.map((r) => [prettyDate(r.date), dayName(r.date), ...profitCols(r)]),
      foot: ["GRAND TOTAL", "", ...profitCols(tot)],
    };
  }
  return {
    title: `Custom Sales & Profit Report (${prettyDate(from)} to ${prettyDate(to)})`,
    head: ["Date", "Day", ...combinedFullHead],
    numeric: [2, 3, 4, 5, 6, 7, 8, 9, 10],
    rows: rows.map((r) => [prettyDate(r.date), dayName(r.date), ...combinedCols(r, true)]),
    foot: ["GRAND TOTAL", "", ...combinedCols(tot, true)],
  };
}
