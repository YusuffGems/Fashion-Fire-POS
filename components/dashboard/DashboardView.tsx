"use client";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CreditCard,
  IndianRupee,
  PackagePlus,
  ReceiptText,
  ShoppingBag,
  Smartphone,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { useState } from "react";
import { Badge, Card, Stat } from "@/components/ui/Card";
import { Table } from "@/components/ui/Table";
import { PageHeader } from "@/components/ui/PageHeader";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { BillReceiptModal } from "@/components/sales/BillReceiptModal";
import { bills, categoryTotals, dashboard, LOW_STOCK_THRESHOLD, stockLines, type Bill } from "@/lib/calc";
import { getShopProfile, money, num, prettyDate, prettyMonth, todayISO } from "@/lib/format";
import type { AppData } from "@/lib/types";

export function DashboardView({ data }: { data: AppData }) {
  const k = dashboard(data);
  const shop = getShopProfile(data);
  const cats = categoryTotals(data);
  const recent = bills(data).slice(0, 5);
  const lowStockList = stockLines(data).filter((l) => l.balance < LOW_STOCK_THRESHOLD);
  const ym = todayISO().slice(0, 7);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);

  const tot = cats.reduce(
    (a, c) => ({
      inQty: a.inQty + c.inQty,
      sold: a.sold + c.sold,
      balance: a.balance + c.balance,
      costValue: a.costValue + c.costValue,
      sales: a.sales + c.sales,
    }),
    { inQty: 0, sold: 0, balance: 0, costValue: 0, sales: 0 }
  );

  const exportTables = () => [
    {
      title: `${shop.shopName} — Dashboard Summary`,
      subtitle: `As on ${prettyDate(todayISO())}`,
      head: ["Metric", "Value"],
      numeric: [1],
      rows: [
        ["Today's Sales", money(k.today.sales)],
        ["Today's Gross Profit", money(k.today.grossProfit)],
        ["Today's Net Profit", money(k.today.netProfit)],
        ["Today's Cash", money(k.today.cash)],
        ["Today's GPay / UPI", money(k.today.gpay)],
        ["Today's Card", money(k.today.card)],
        ["Overall Total Sales (All-Time)", money(k.totalSales)],
        ["Overall Gross Profit (All-Time)", money(k.grossProfit)],
        ["Overall Net Profit (All-Time)", money(k.overallNetProfit)],
        ["Balance Stock (pcs)", num(k.balance)],
        ["Low Stock Items (<10 pcs)", num(k.lowStock)],
        ["Saved Customers", num(k.customersCount)],
      ],
    },
    {
      title: "Category-wise Stock & Sales",
      head: ["Category", "Stock In", "Sold", "Balance", "Value at Cost", "Sales"],
      numeric: [1, 2, 3, 4, 5],
      rows: cats.map((c) => [c.name, num(c.inQty), num(c.sold), num(c.balance), money(c.costValue), money(c.sales)]),
      foot: ["TOTAL", num(tot.inQty), num(tot.sold), num(tot.balance), money(tot.costValue), money(tot.sales)],
    },
  ];

  const quick = [
    { href: "/sales?new=1", label: "New Bill", icon: ShoppingBag },
    { href: "/stock?new=1", label: "Add Stock", icon: PackagePlus },
    { href: "/reports?view=sales&period=daily", label: "Sales Flow", icon: IndianRupee },
    { href: "/reports?view=profit&period=daily", label: "Profit Flow", icon: TrendingUp },
  ];

  return (
    <>
      <PageHeader
        title={`${shop.shopName} POS`}
        subtitle={`${prettyDate(todayISO())} · ${shop.instagram || "@ff39.in"}`}
        actions={<ExportButtons build={exportTables} fileName="fashion-fire-dashboard" />}
      />

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {quick.map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="flex flex-col items-center gap-1.5 rounded-2xl bg-white p-3 text-center text-[11px] font-semibold ring-1 ring-zinc-200 shadow-xs transition hover:ring-brand-400 active:scale-[.98] dark:bg-zinc-900 dark:ring-zinc-800 sm:text-sm"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400">
              <q.icon size={20} />
            </span>
            {q.label}
          </Link>
        ))}
      </div>

      {/* TODAY'S SALES & DAILY PROFIT — Clickable separate flows */}
      <div className="mb-2 mt-6 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
          Today&apos;s Sales & Daily Profit (Tap card for separate report)
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link
          href="/reports?view=sales&period=daily"
          className="group block rounded-2xl transition hover:scale-[1.01] focus:outline-none"
        >
          <div className="h-full rounded-2xl bg-white p-3.5 ring-1 ring-zinc-200/80 shadow-sm transition group-hover:ring-brand-500 dark:bg-zinc-900 dark:ring-zinc-800">
            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              <span>Today&apos;s Sales</span>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-brand-600 dark:text-brand-400">
                Open <ArrowUpRight size={12} />
              </span>
            </div>
            <div className="mt-1 text-xl font-bold tabular text-brand-600 dark:text-brand-400 sm:text-2xl">
              {money(k.today.sales)}
            </div>
            <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {num(k.today.pcs)} pcs · {num(k.today.billsCount)} bills →
            </div>
          </div>
        </Link>

        <Link
          href="/reports?view=profit&period=daily"
          className="group block rounded-2xl transition hover:scale-[1.01] focus:outline-none"
        >
          <div className="h-full rounded-2xl bg-white p-3.5 ring-1 ring-zinc-200/80 shadow-sm transition group-hover:ring-emerald-500 dark:bg-zinc-900 dark:ring-zinc-800">
            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              <span>Today&apos;s Daily Profit</span>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                Open <ArrowUpRight size={12} />
              </span>
            </div>
            <div
              className={`mt-1 text-xl font-bold tabular sm:text-2xl ${
                k.today.netProfit >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              }`}
            >
              {money(k.today.netProfit)}
            </div>
            <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Gross {money(k.today.grossProfit)} − Exp {money(k.today.expenses)} →
            </div>
          </div>
        </Link>

        <Link
          href="/reports?view=sales&period=monthly"
          className="group block rounded-2xl transition hover:scale-[1.01] focus:outline-none"
        >
          <div className="h-full rounded-2xl bg-white p-3.5 ring-1 ring-zinc-200/80 shadow-sm transition group-hover:ring-brand-500 dark:bg-zinc-900 dark:ring-zinc-800">
            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              <span>Overall Total Sales</span>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-zinc-500 group-hover:text-brand-600">
                Sales <ArrowUpRight size={12} />
              </span>
            </div>
            <div className="mt-1 text-xl font-bold tabular sm:text-2xl">{money(k.totalSales)}</div>
            <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              This Month: {money(k.month.sales)}
            </div>
          </div>
        </Link>

        <Link
          href="/reports?view=profit&period=monthly"
          className="group block rounded-2xl transition hover:scale-[1.01] focus:outline-none"
        >
          <div className="h-full rounded-2xl bg-white p-3.5 ring-1 ring-zinc-200/80 shadow-sm transition group-hover:ring-emerald-500 dark:bg-zinc-900 dark:ring-zinc-800">
            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              <span>Overall Net Profit</span>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                Profit <ArrowUpRight size={12} />
              </span>
            </div>
            <div
              className={`mt-1 text-xl font-bold tabular sm:text-2xl ${
                k.overallNetProfit >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              }`}
            >
              {money(k.overallNetProfit)}
            </div>
            <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Gross Profit: {money(k.grossProfit)}
            </div>
          </div>
        </Link>
      </div>

      {/* TODAY'S PAYMENT COLLECTION (CASH / GPAY / CARD) */}
      <h2 className="mb-2 mt-6 text-xs font-bold uppercase tracking-wider text-zinc-500">
        Today&apos;s Customer Payment Collection
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Cash"
          value={money(k.today.cash)}
          hint={
            <span className="inline-flex items-center gap-1">
              <IndianRupee size={12} /> Counter cash
            </span>
          }
        />
        <Stat
          label="GPay / UPI"
          value={money(k.today.gpay)}
          tone="good"
          hint={
            <span className="inline-flex items-center gap-1">
              <Smartphone size={12} /> Digital QR / UPI
            </span>
          }
        />
        <Stat
          label="Card"
          value={money(k.today.card)}
          hint={
            <span className="inline-flex items-center gap-1">
              <CreditCard size={12} /> Debit / Credit card
            </span>
          }
        />
        <Stat
          label="Credit / Due"
          value={money(k.today.credit)}
          tone={k.today.credit > 0 ? "bad" : "default"}
          hint={`${prettyMonth(ym)} Net: ${money(k.month.netProfit)}`}
        />
      </div>

      {/* STOCK HEALTH & RESTOCK ALERTS (< 10 PCS) */}
      <h2 className="mb-2 mt-6 text-xs font-bold uppercase tracking-wider text-zinc-500">
        Inventory & Restock Status
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Available Stock"
          value={`${num(k.balance)} pcs`}
          hint={`In ${num(k.stockIn)} · Sold ${num(k.sold)}`}
        />
        <Stat
          label="Low Stock (<10 pcs)"
          value={`${num(k.lowStock)} items`}
          tone={k.lowStock > 0 ? "bad" : "good"}
          hint={
            <Link href="/stock?low=1" className="font-semibold underline">
              Open Restock List
            </Link>
          }
        />
        <Stat
          label="Saved Customers"
          value={num(k.customersCount)}
          hint={
            <Link href="/customers" className="inline-flex items-center gap-1 underline">
              <UserCheck size={12} /> View Mobiles
            </Link>
          }
        />
        <Stat
          label="Party Dues"
          value={money(k.dues)}
          tone={k.dues > 0 ? "bad" : "default"}
          hint={
            <Link href="/parties" className="underline">
              View Suppliers
            </Link>
          }
        />
      </div>

      {/* Low Stock Highlight Card if items < 10 */}
      {lowStockList.length > 0 && (
        <Card
          className="mt-6 border border-amber-300 dark:border-amber-800/70"
          title={
            <span className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
              <AlertTriangle size={18} /> Low Stock Alert — Below 10 Pieces ({lowStockList.length})
            </span>
          }
          action={
            <Link href="/stock?low=1" className="flex items-center gap-1 text-sm font-semibold text-brand-600">
              Restock All <ArrowRight size={14} />
            </Link>
          }
        >
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {lowStockList.slice(0, 6).map((item) => (
              <Link
                key={item.key}
                href="/stock?low=1"
                className={`flex items-center justify-between rounded-xl p-2.5 ring-1 transition ${
                  item.balance <= 2
                    ? "bg-red-50/80 ring-red-200 dark:bg-red-950/30 dark:ring-red-900"
                    : "bg-amber-50/80 ring-amber-200 dark:bg-amber-950/20 dark:ring-amber-900"
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{item.product}</div>
                  <div className="text-xs text-zinc-500">
                    {item.category} · Size {item.size}
                  </div>
                </div>
                <Badge tone={item.balance <= 2 ? "bad" : "brand"}>{item.balance} left</Badge>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Category Summary & Recent Bills */}
      <div className="mt-6 grid gap-4 lg:grid-cols-5">
        <Card
          title="Category-wise Stock & Sales"
          className="lg:col-span-3"
          action={
            <Link href="/stock" className="flex items-center gap-1 text-sm text-brand-600">
              Stock <ArrowRight size={14} />
            </Link>
          }
        >
          <Table
            dense
            rowKey={(r) => r.name}
            rows={cats}
            cols={[
              { key: "n", label: "Category", render: (r) => r.name },
              { key: "i", label: "In", num: true, render: (r) => num(r.inQty) },
              { key: "s", label: "Sold", num: true, render: (r) => num(r.sold) },
              {
                key: "b",
                label: "Bal",
                num: true,
                render: (r) => (
                  <span className={r.balance < 10 ? "font-bold text-amber-600 dark:text-amber-400" : "font-bold"}>
                    {num(r.balance)}
                  </span>
                ),
              },
              { key: "v", label: "Sales", num: true, render: (r) => money(r.sales) },
            ]}
            foot={["TOTAL", num(tot.inQty), num(tot.sold), num(tot.balance), money(tot.sales)]}
          />
        </Card>

        <Card
          title="Recent Client Bills"
          className="lg:col-span-2"
          action={
            <Link href="/sales" className="flex items-center gap-1 text-sm text-brand-600">
              All Bills <ArrowRight size={14} />
            </Link>
          }
        >
          {recent.length === 0 ? (
            <p className="text-sm text-zinc-500">No bills created yet.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {recent.map((b) => (
                <li key={b.key} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">
                      Bill #{b.billNo} {b.customer && <span className="font-normal text-zinc-500">· {b.customer}</span>}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {prettyDate(b.date)} · {b.paymentMode}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBill(b)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand-50 px-2 text-xs font-semibold text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
                    >
                      <ReceiptText size={13} /> Share
                    </button>
                    <div className="font-bold tabular">{money(b.total)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
        <Boxes size={14} /> Backend Storage:{" "}
        {data.storage === "firebase" ? "Firebase Firestore Cloud" : "Local JSON (Add Firebase keys in .env.local for cloud sync)"}
      </div>

      <BillReceiptModal data={data} bill={selectedBill} onClose={() => setSelectedBill(null)} />
    </>
  );
}
