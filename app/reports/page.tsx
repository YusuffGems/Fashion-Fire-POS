"use client";
import { Calendar, FileStack, IndianRupee, MessageCircle, Package, Share2, TrendingUp } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { DataGate } from "@/components/ui/DataGate";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, Stat } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { Field, Input } from "@/components/ui/Field";
import { MonthPicker } from "@/components/ui/MonthPicker";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import {
  customTable,
  dailyTable,
  monthlyTable,
  weeklyTable,
  type ReportMode as BaseReportMode,
} from "@/components/reports/reportTables";
import { productProfitTable } from "@/components/reports/productProfitTable";
import { metrics, monthRange, stockLines, type Metrics } from "@/lib/calc";
import { downloadExcel, type Table as T } from "@/lib/export";
import { shareReportOnWhatsApp, shareReportPDF } from "@/lib/reportShare";
import { currentMonth, dayName, fyLabel, getShopProfile, money, num, prettyDate, prettyMonth, todayISO } from "@/lib/format";
import type { AppData } from "@/lib/types";

type ExtendedMode = BaseReportMode | "product";
const VALID_MODES: ExtendedMode[] = ["sales", "profit", "product", "combined"];

function ReportTable({ t }: { t: T }) {
  const numCols = new Set(t.numeric ?? []);
  return (
    <div className="-mx-4 overflow-x-auto touch-pan-x sm:mx-0">
      <table className="w-full min-w-max border-collapse text-sm">
        <thead>
          <tr>
            {t.head.map((h, i) => (
              <th
                key={h}
                className={cn(
                  "bg-zinc-100 px-3 py-2 text-[11px] font-semibold uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
                  numCols.has(i) ? "text-right" : "text-left",
                  i === 0 && "pl-4 sm:pl-3"
                )}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.rows.map((r, ri) => {
            const empty = r.slice(2).every((c) => c === "₹0" || c === "0" || c === "0%");
            return (
              <tr
                key={ri}
                className={cn(
                  empty ? "text-zinc-400 dark:text-zinc-600" : "bg-white font-medium dark:bg-zinc-900"
                )}
              >
                {r.map((c, i) => (
                  <td
                    key={i}
                    className={cn(
                      "border-b border-zinc-100 px-3 py-2.5 dark:border-zinc-800",
                      numCols.has(i) && "text-right tabular",
                      !empty && i === 2 && "font-bold text-zinc-900 dark:text-white",
                      i === 0 && "pl-4 sm:pl-3"
                    )}
                  >
                    {c}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
        {t.foot && (
          <tfoot>
            <tr>
              {t.foot.map((c, i) => (
                <td
                  key={i}
                  className={cn(
                    "bg-brand-50 px-3 py-2.5 font-bold dark:bg-brand-900/30",
                    numCols.has(i) && "text-right tabular",
                    i === 0 && "pl-4 sm:pl-3"
                  )}
                >
                  {c}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

function buildSingleDayReport(data: AppData, dateStr: string, mode: ExtendedMode): T {
  const m: Metrics = metrics(data, dateStr, dateStr);
  const labelDate = prettyDate(dateStr);
  const dName = dayName(dateStr);
  const baseMode: BaseReportMode = mode === "product" ? "profit" : mode;

  if (baseMode === "sales") {
    return {
      title: `Single Day Sales Report — ${labelDate} (${dName})`,
      subtitle: `Sales summary for ${labelDate}`,
      head: ["Date", "Day", "Bills", "Pcs", "Total Sales", "Cash", "GPay/UPI", "Card", "Credit"],
      numeric: [2, 3, 4, 5, 6, 7, 8],
      rows: [
        [
          labelDate,
          dName,
          num(m.billsCount),
          num(m.pcs),
          money(m.sales),
          money(m.cash),
          money(m.gpay),
          money(m.card),
          money(m.credit),
        ],
      ],
      foot: ["TOTAL", "", num(m.billsCount), num(m.pcs), money(m.sales), money(m.cash), money(m.gpay), money(m.card), money(m.credit)],
    };
  }

  if (baseMode === "profit") {
    const margin = m.sales > 0 ? `${Math.round((m.netProfit / m.sales) * 100)}%` : "0%";
    return {
      title: `Single Day Profit Report — ${labelDate} (${dName})`,
      subtitle: `Profit summary for ${labelDate}`,
      head: ["Date", "Day", "Pcs", "Total Sales", "Gross Profit", "Expenses", "Net Profit", "Margin %"],
      numeric: [2, 3, 4, 5, 6, 7],
      rows: [
        [
          labelDate,
          dName,
          num(m.pcs),
          money(m.sales),
          money(m.grossProfit),
          money(m.expenses),
          money(m.netProfit),
          margin,
        ],
      ],
      foot: ["TOTAL", "", num(m.pcs), money(m.sales), money(m.grossProfit), money(m.expenses), money(m.netProfit), margin],
    };
  }

  return {
    title: `Single Day Report — ${labelDate} (${dName})`,
    subtitle: `Sales & Profit summary for ${labelDate}`,
    head: ["Date", "Day", "Pcs", "Sales", "Cash", "GPay/UPI", "Card", "Credit", "Gross Profit", "Expenses", "Net Profit"],
    numeric: [2, 3, 4, 5, 6, 7, 8, 9, 10],
    rows: [
      [
        labelDate,
        dName,
        num(m.pcs),
        money(m.sales),
        money(m.cash),
        money(m.gpay),
        money(m.card),
        money(m.credit),
        money(m.grossProfit),
        money(m.expenses),
        money(m.netProfit),
      ],
    ],
    foot: ["TOTAL", "", num(m.pcs), money(m.sales), money(m.cash), money(m.gpay), money(m.card), money(m.credit), money(m.grossProfit), money(m.expenses), money(m.netProfit)],
  };
}

function Reports({ data }: { data: AppData }) {
  const searchParams = useSearchParams();
  const shop = useMemo(() => getShopProfile(data), [data]);
  const today = useMemo(() => todayISO(), []);
  const currentMon = useMemo(() => currentMonth(), []);

  const initialView = (searchParams.get("view") as ExtendedMode) || "sales";
  const initialPeriod = (searchParams.get("period") as "daily" | "weekly" | "monthly" | "custom") || "daily";

  const [mode, setMode] = useState<ExtendedMode>(
    VALID_MODES.includes(initialView) ? initialView : "sales"
  );
  const [tab, setTab] = useState<"daily" | "weekly" | "monthly" | "custom">(
    ["daily", "weekly", "monthly", "custom"].includes(initialPeriod) ? initialPeriod : "daily"
  );
  const [selectedDay, setSelectedDay] = useState<string>(today);
  const [month, setMonth] = useState(currentMon);
  const [fromDate, setFromDate] = useState(`${currentMon}-01`);
  const [toDate, setToDate] = useState(today);

  useEffect(() => {
    const v = searchParams.get("view") as ExtendedMode | null;
    const p = searchParams.get("period") as "daily" | "weekly" | "monthly" | "custom" | null;
    if (v && VALID_MODES.includes(v)) setMode(v);
    if (p && ["daily", "weekly", "monthly", "custom"].includes(p)) setTab(p);
  }, [searchParams]);

  const [f, to] = useMemo(
    () =>
      tab === "daily"
        ? [selectedDay || today, selectedDay || today]
        : tab === "custom"
        ? [fromDate, toDate]
        : monthRange(month),
    [tab, selectedDay, today, fromDate, toDate, month]
  );

  const baseMode: BaseReportMode = mode === "product" ? "profit" : mode;
  const isSingleCustomDate = Boolean(tab === "custom" && fromDate && toDate && fromDate === toDate);

  const t: T = useMemo(() => {
    if (tab === "daily") return buildSingleDayReport(data, selectedDay || today, baseMode);
    if (tab === "weekly") return weeklyTable(data, month, baseMode);
    if (tab === "monthly") return monthlyTable(data, month, baseMode);
    if (isSingleCustomDate) return buildSingleDayReport(data, fromDate, baseMode);
    return customTable(data, fromDate, toDate, baseMode);
  }, [data, tab, selectedDay, today, month, fromDate, toDate, baseMode, isSingleCustomDate]);

  const productTableData: T = useMemo(
    () => ({
      ...productProfitTable(data, f, to),
      numeric: [3, 4, 5, 6, 7, 8, 9],
    }),
    [data, f, to]
  );

  const activeTable: T = mode === "product" ? productTableData : t;
  const m = useMemo(() => metrics(data, f, to), [data, f, to]);
  const todayStats = useMemo(() => metrics(data, today, today), [data, today]);

  const fileBase = `fashion-fire-${mode}-${tab}-report`;

  const fullPack = async () => {
    const lines = stockLines(data);
    await downloadExcel(
      [
        dailyTable(data, month, "sales"),
        dailyTable(data, month, "profit"),
        productProfitTable(data, ...monthRange(month), prettyMonth(month)),
        weeklyTable(data, month, "sales"),
        weeklyTable(data, month, "profit"),
        monthlyTable(data, month, "combined"),
        {
          title: "Stock Balance",
          head: ["Category", "Product", "Size", "Sleeve", "In", "Sold", "Balance", "Value at Cost"],
          numeric: [4, 5, 6, 7],
          rows: lines.map((l) => [l.category, l.product, l.size, l.sleeve, l.inQty, l.sold, l.balance, Math.round(l.costValue)]),
        },
      ],
      `fashion-fire-full-report-${month}`
    );
  };

  return (
    <>
      <PageHeader
        title={
          mode === "sales"
            ? "Sales Report Flow (Daily / Weekly / Monthly / Custom)"
            : mode === "product"
            ? "Product-Wise Profit Report (Daily / Weekly / Monthly / Custom)"
            : mode === "profit"
            ? "Profit Report Flow (Daily / Weekly / Monthly / Custom)"
            : "Combined Sales & Profit Reports"
        }
        subtitle="Select a single day, week, month or custom range & share WhatsApp or PDF"
        actions={
          <>
            <Button
              size="sm"
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={() => shareReportOnWhatsApp(activeTable, shop)}
            >
              <MessageCircle size={15} /> Share WhatsApp
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => shareReportPDF(activeTable, shop, fileBase, true)}
            >
              <Share2 size={15} /> Share PDF
            </Button>
            <ExportButtons build={() => [activeTable]} fileName={fileBase} landscape />
            <Button size="sm" variant="secondary" onClick={fullPack}>
              <FileStack size={15} /> Full Pack
            </Button>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setMode("sales")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-2xl p-3 text-sm font-bold ring-1",
            mode === "sales"
              ? "bg-brand-600 text-white ring-brand-600"
              : "bg-white text-zinc-700 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-800"
          )}
        >
          <IndianRupee size={17} /> Sales Flow
        </button>
        <button
          type="button"
          onClick={() => setMode("profit")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-2xl p-3 text-sm font-bold ring-1",
            mode === "profit"
              ? "bg-emerald-600 text-white ring-emerald-600"
              : "bg-white text-zinc-700 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-800"
          )}
        >
          <TrendingUp size={17} /> Profit Flow
        </button>
        <button
          type="button"
          onClick={() => setMode("product")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-2xl p-3 text-sm font-bold ring-1",
            mode === "product"
              ? "bg-indigo-600 text-white ring-indigo-600"
              : "bg-white text-zinc-700 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-800"
          )}
        >
          <Package size={17} /> Product Profit
        </button>
        <button
          type="button"
          onClick={() => setMode("combined")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-2xl p-3 text-sm font-bold ring-1",
            mode === "combined"
              ? "bg-zinc-900 text-white ring-zinc-900 dark:bg-zinc-100 dark:text-zinc-900"
              : "bg-white text-zinc-700 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-800"
          )}
        >
          All Combined
        </button>
      </div>

      <div className="mb-3">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "daily", label: "Daily (Single Day)" },
            { value: "weekly", label: mode === "profit" || mode === "product" ? "Weekly Profit" : mode === "sales" ? "Weekly Sales" : "Weekly" },
            { value: "monthly", label: mode === "profit" || mode === "product" ? "Monthly Profit" : mode === "sales" ? "Monthly Sales" : "Monthly" },
            { value: "custom", label: "Custom / Single Date" },
          ]}
        />
      </div>

      {/* Single Day Selector for Daily Tab */}
      {tab === "daily" && (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
          <Field label="Select Single Date for Report (Today or Past Date)" className="min-w-[210px]">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-brand-600" />
              <Input
                type="date"
                value={selectedDay}
                onChange={(e) => {
                  if (e.target.value) {
                    setSelectedDay(e.target.value);
                    setMonth(e.target.value.slice(0, 7));
                  }
                }}
              />
            </div>
          </Field>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setSelectedDay(today);
                setMonth(currentMon);
              }}
            >
              Today ({prettyDate(today)})
            </Button>
            <Button
              size="sm"
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={() => shareReportOnWhatsApp(activeTable, shop)}
            >
              <MessageCircle size={14} /> Send Single Day WhatsApp
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => shareReportPDF(activeTable, shop, `${fileBase}-${selectedDay}`, true)}
            >
              <Share2 size={14} /> Share Day PDF
            </Button>
          </div>
        </div>
      )}

      {/* Custom Date / Single Date Controls */}
      {tab === "custom" && (
        <div className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
          <Field label="From Date" className="min-w-[150px] flex-1">
            <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </Field>
          <Field label="To Date (Same as From for Single Day)" className="min-w-[150px] flex-1">
            <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setFromDate(today);
                setToDate(today);
              }}
            >
              Single Day (Today)
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setToDate(fromDate || today);
              }}
            >
              Match Single Date
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const d = new Date();
                d.setDate(d.getDate() - 6);
                setFromDate(d.toISOString().slice(0, 10));
                setToDate(today);
              }}
            >
              Last 7 Days
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setFromDate(`${currentMon}-01`);
                setToDate(today);
              }}
            >
              This Month
            </Button>
          </div>
        </div>
      )}

      {/* Month Picker for Weekly / Monthly */}
      {(tab === "weekly" || tab === "monthly") && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <MonthPicker value={month} onChange={setMonth} label={tab === "monthly" ? fyLabel(month) : prettyMonth(month)} />
          <div className="text-xs text-zinc-500">
            Today ({prettyDate(today)}):{" "}
            {mode === "profit" || mode === "product" ? (
              <b className="text-emerald-600 dark:text-emerald-400">Net Profit {money(todayStats.netProfit)}</b>
            ) : (
              <b className="text-brand-600 dark:text-brand-400">Sales {money(todayStats.sales)}</b>
            )}
          </div>
        </div>
      )}

      {/* Mode-Specific Summary Cards */}
      {tab !== "monthly" && mode === "sales" && (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label="Total Sales" value={money(m.sales)} tone="brand" hint={`${num(m.pcs)} pcs · ${num(m.billsCount)} bills`} />
          <Stat label="Cash Sales" value={money(m.cash)} />
          <Stat label="GPay / UPI" value={money(m.gpay)} tone="good" />
          <Stat label="Card Sales" value={money(m.card)} />
          <Stat label="Credit / Due" value={money(m.credit)} tone={m.credit > 0 ? "bad" : "default"} />
        </div>
      )}

      {tab !== "monthly" && (mode === "profit" || mode === "product") && (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Total Revenue" value={money(m.sales)} hint={`${num(m.pcs)} pcs sold`} />
          <Stat label="Gross Product Profit" value={money(m.grossProfit)} tone="good" />
          <Stat label="Shop Expenses" value={money(m.expenses)} tone="bad" />
          <Stat
            label="Net Profit"
            value={money(m.netProfit)}
            tone={m.netProfit >= 0 ? "good" : "bad"}
            hint={m.sales > 0 ? `Net Margin: ${Math.round((m.netProfit / m.sales) * 100)}%` : undefined}
          />
        </div>
      )}

      {tab !== "monthly" && mode === "combined" && (
        <>
          <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Period Sales" value={money(m.sales)} tone="brand" hint={`${num(m.pcs)} pcs · ${num(m.billsCount)} bills`} />
            <Stat label="Gross Profit" value={money(m.grossProfit)} tone="good" />
            <Stat label="Shop Expenses" value={money(m.expenses)} tone="bad" />
            <Stat label="Net Profit" value={money(m.netProfit)} tone={m.netProfit >= 0 ? "good" : "bad"} />
          </div>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Cash Received" value={money(m.cash)} />
            <Stat label="GPay / UPI" value={money(m.gpay)} />
            <Stat label="Card Payments" value={money(m.card)} />
            <Stat label="Credit / Pending" value={money(m.credit)} />
          </div>
        </>
      )}

      <Card
        title={activeTable.title}
        action={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shareReportOnWhatsApp(activeTable, shop)}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300"
            >
              <MessageCircle size={13} /> WhatsApp
            </button>
            <button
              type="button"
              onClick={() => shareReportPDF(activeTable, shop, fileBase, true)}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand-50 px-2.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-900/30 dark:text-brand-300"
            >
              <Share2 size={13} /> Share PDF
            </button>
          </div>
        }
      >
        {activeTable.subtitle && <p className="-mt-2 mb-3 text-xs text-zinc-500">{activeTable.subtitle}</p>}
        <ReportTable t={activeTable} />
      </Card>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <DataGate>{(d) => <Reports data={d} />}</DataGate>
    </Suspense>
  );
}