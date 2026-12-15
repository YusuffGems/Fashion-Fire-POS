"use client";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTheme } from "next-themes";
import { DataGate } from "@/components/ui/DataGate";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { MonthPicker } from "@/components/ui/MonthPicker";
import { categoryTotals, dailyRows, expenseByHead, monthlyRows } from "@/lib/calc";
import { currentMonth, fyLabel, money, prettyMonth } from "@/lib/format";
import type { AppData } from "@/lib/types";

const BRAND = "#ef3207", GREEN = "#10b981", ORANGE = "#f97316", SLATE = "#64748b";
const short = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(1)}L` : n >= 1000 ? `${(n / 1000).toFixed(0)}k` : String(n));

function Charts({ data }: { data: AppData }) {
  const [month, setMonth] = useState(currentMonth());
  const { resolvedTheme } = useTheme();
  const axis = resolvedTheme === "dark" ? "#a1a1aa" : "#52525b";
  const grid = resolvedTheme === "dark" ? "#27272a" : "#e4e4e7";
  const daily = useMemo(() => dailyRows(data, month).map((r) => ({ day: Number(r.date.slice(8)), Sales: r.sales, Profit: Math.round(r.grossProfit) })), [data, month]);
  const monthly = useMemo(() => monthlyRows(data, month).map((r) => ({ m: prettyMonth(r.month).slice(0, 3), Sales: r.sales, Expenses: r.expenses })), [data, month]);
  const cats = useMemo(() => categoryTotals(data).map((c) => ({ name: c.name.replace(/\s*\(.*\)/, ""), Balance: c.balance, Sold: c.sold })), [data]);
  const heads = useMemo(() => expenseByHead(data, month).filter((h) => h.amount > 0), [data, month]);
  const tip = { contentStyle: { borderRadius: 12, border: "none", boxShadow: "0 4px 20px rgba(0,0,0,.12)", background: resolvedTheme === "dark" ? "#18181b" : "#fff" }, formatter: (v: number) => money(v) };
  return (
    <>
      <PageHeader title="Charts" subtitle="See how the shop is doing" />
      <div className="mb-4"><MonthPicker value={month} onChange={setMonth} /></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title={`Daily sales — ${prettyMonth(month)}`}>
          <div className="h-64"><ResponsiveContainer><BarChart data={daily} margin={{ left: -16, right: 4 }}>
            <CartesianGrid vertical={false} stroke={grid} /><XAxis dataKey="day" tick={{ fill: axis, fontSize: 11 }} interval={2} /><YAxis tickFormatter={short} tick={{ fill: axis, fontSize: 11 }} />
            <Tooltip {...tip} labelFormatter={(l) => `Day ${l}`} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Sales" fill={BRAND} radius={[4, 4, 0, 0]} /><Bar dataKey="Profit" fill={GREEN} radius={[4, 4, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
        </Card>
        <Card title={`Sales vs expenses — ${fyLabel(month)}`}>
          <div className="h-64"><ResponsiveContainer><BarChart data={monthly} margin={{ left: -16, right: 4 }}>
            <CartesianGrid vertical={false} stroke={grid} /><XAxis dataKey="m" tick={{ fill: axis, fontSize: 11 }} /><YAxis tickFormatter={short} tick={{ fill: axis, fontSize: 11 }} />
            <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Sales" fill={BRAND} radius={[4, 4, 0, 0]} /><Bar dataKey="Expenses" fill={ORANGE} radius={[4, 4, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
        </Card>
        <Card title="Stock by category (pieces)">
          <div style={{ height: Math.max(240, cats.length * 34) }}><ResponsiveContainer><BarChart data={cats} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid horizontal={false} stroke={grid} /><XAxis type="number" tick={{ fill: axis, fontSize: 11 }} /><YAxis type="category" dataKey="name" width={96} tick={{ fill: axis, fontSize: 11 }} />
            <Tooltip contentStyle={tip.contentStyle} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="Balance" stackId="a" fill={BRAND} /><Bar dataKey="Sold" stackId="a" fill={SLATE} radius={[0, 4, 4, 0]} />
          </BarChart></ResponsiveContainer></div>
        </Card>
        <Card title={`Expenses by head — ${prettyMonth(month)}`}>
          {heads.length === 0 ? <p className="text-sm text-zinc-500">No expenses this month.</p> : (
            <div style={{ height: Math.max(200, heads.length * 36) }}><ResponsiveContainer><BarChart data={heads} layout="vertical" margin={{ left: 8, right: 16 }}>
              <CartesianGrid horizontal={false} stroke={grid} /><XAxis type="number" tickFormatter={short} tick={{ fill: axis, fontSize: 11 }} /><YAxis type="category" dataKey="head" width={110} tick={{ fill: axis, fontSize: 11 }} />
              <Tooltip {...tip} /><Bar dataKey="amount" name="Amount" fill={ORANGE} radius={[0, 4, 4, 0]} />
            </BarChart></ResponsiveContainer></div>)}
        </Card>
      </div>
    </>
  );
}

export default function Page() {
  return <DataGate>{(d) => <Charts data={d} />}</DataGate>;
}
