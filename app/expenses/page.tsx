"use client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DataGate } from "@/components/ui/DataGate";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, Empty, Stat } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { Table } from "@/components/ui/Table";
import { MonthPicker } from "@/components/ui/MonthPicker";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { useToast } from "@/components/ui/Toast";
import { ExpenseForm } from "@/components/expenses/ExpenseForm";
import { api, useData } from "@/lib/api";
import { expenseByHead, expenseDaily, expenseMonthly } from "@/lib/calc";
import { currentMonth, dayName, daysInMonth, fyLabel, money, num, prettyDate, prettyMonth, todayISO } from "@/lib/format";
import type { AppData, Expense, WithId } from "@/lib/types";

function ExpensesPage({ data }: { data: AppData }) {
  const params = useSearchParams();
  const router = useRouter();
  const { refresh } = useData();
  const toast = useToast();
  const [month, setMonth] = useState(currentMonth());
  const [tab, setTab] = useState<"entries" | "head" | "day" | "month">("entries");
  const [edit, setEdit] = useState<WithId<Expense> | null>(null);
  const open = params.get("new") === "1" || !!edit;
  const close = () => { setEdit(null); router.replace("/expenses"); };

  const list = data.expenses.filter((e) => e.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const total = list.reduce((a, e) => a + Number(e.amount), 0);
  const today = data.expenses.filter((e) => e.date === todayISO()).reduce((a, e) => a + Number(e.amount), 0);
  const heads = expenseByHead(data, month);
  const daily = expenseDaily(data, month);
  const monthly = expenseMonthly(data, month);
  const maxHead = Math.max(1, ...heads.map((h) => h.amount));

  async function del(id: number) {
    if (!confirm("Delete this expense?")) return;
    try { await api.remove("expenses", id); await refresh(); toast("Deleted"); } catch (e) { toast((e as Error).message, "err"); }
  }
  const exportTables = () => [
    { title: `Expenses — ${prettyMonth(month)}`, head: ["Date", "Head", "Description", "Paid by", "Amount"], numeric: [4],
      rows: [...list].reverse().map((e) => [prettyDate(e.date), e.head, e.description, e.paymentMode, money(e.amount)]), foot: ["TOTAL", "", "", "", money(total)] },
    { title: `Head-wise — ${prettyMonth(month)}`, head: ["Expense head", "Amount", "Share"], numeric: [1, 2],
      rows: heads.map((h) => [h.head, money(h.amount), total ? `${Math.round((h.amount / total) * 100)}%` : "-"]), foot: ["TOTAL", money(total), "100%"] },
    { title: `Day-wise — ${prettyMonth(month)}`, head: ["Date", "Day", "Entries", "Amount"], numeric: [2, 3],
      rows: daily.map((r) => [prettyDate(r.date), dayName(r.date), r.entries, money(r.amount)]), foot: ["GRAND TOTAL", "", daily.reduce((a, r) => a + r.entries, 0), money(total)] },
    { title: `Month-wise — ${fyLabel(month)}`, head: ["Month", "Entries", "Amount"], numeric: [1, 2],
      rows: monthly.map((r) => [prettyMonth(r.month), r.entries, money(r.amount)]), foot: ["GRAND TOTAL", monthly.reduce((a, r) => a + r.entries, 0), money(monthly.reduce((a, r) => a + r.amount, 0))] },
  ];

  return (
    <>
      <PageHeader title="Expenses" subtitle="Shop running costs"
        actions={<><ExportButtons build={exportTables} fileName="fashion-fire-expenses" /><Button size="sm" onClick={() => router.push("/expenses?new=1")}><Plus size={16} />Add</Button></>} />
      <div className="mb-4"><MonthPicker value={month} onChange={setMonth} /></div>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Today" value={money(today)} />
        <Stat label={prettyMonth(month)} value={money(total)} tone="bad" />
        <Stat label="Entries" value={num(list.length)} />
        <Stat label="Avg / day" value={money(total / daysInMonth(month))} />
      </div>
      <div className="mb-3"><Tabs value={tab} onChange={setTab} tabs={[{ value: "entries", label: "Entries" }, { value: "head", label: "Head-wise" }, { value: "day", label: "Day-wise" }, { value: "month", label: "Month-wise" }]} /></div>

      {tab === "entries" && (list.length === 0 ? <Empty title="No expenses this month" /> : (
        <div className="space-y-2">{list.map((e) => (
          <Card key={e.id} pad={false}><div className="flex items-center justify-between gap-2 p-3.5">
            <div className="min-w-0"><div className="font-medium">{e.head}</div><div className="truncate text-xs text-zinc-500">{prettyDate(e.date)} · {e.paymentMode}{e.description ? ` · ${e.description}` : ""}</div></div>
            <div className="flex shrink-0 items-center gap-1"><b className="tabular">{money(e.amount)}</b>
              <button onClick={() => setEdit(e)} className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Edit"><Pencil size={16} /></button>
              <button onClick={() => del(e.id)} className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950" aria-label="Delete"><Trash2 size={16} /></button></div>
          </div></Card>))}
        </div>))}

      {tab === "head" && (
        <Card title={`Head-wise — ${prettyMonth(month)}`}>
          <ul className="space-y-3">{heads.map((h) => (
            <li key={h.head}>
              <div className="mb-1 flex justify-between text-sm"><span>{h.head}</span><b className="tabular">{money(h.amount)}</b></div>
              <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-2 rounded-full bg-orange-500" style={{ width: `${(h.amount / maxHead) * 100}%` }} /></div>
            </li>))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-zinc-100 pt-3 font-semibold dark:border-zinc-800"><span>TOTAL</span><span>{money(total)}</span></div>
        </Card>)}

      {tab === "day" && (
        <Card pad={false}><div className="p-4"><Table dense rowKey={(r) => r.date} rows={daily}
          cols={[{ key: "d", label: "Date", render: (r) => prettyDate(r.date) }, { key: "w", label: "Day", render: (r) => dayName(r.date) },
            { key: "e", label: "Entries", num: true, render: (r) => r.entries || "–" }, { key: "a", label: "Amount", num: true, render: (r) => (r.amount ? money(r.amount) : "–") }]}
          foot={["GRAND TOTAL", "", num(daily.reduce((a, r) => a + r.entries, 0)), money(total)]} /></div></Card>)}

      {tab === "month" && (
        <Card pad={false}><div className="p-4"><Table dense rowKey={(r) => r.month} rows={monthly}
          cols={[{ key: "m", label: fyLabel(month), render: (r) => prettyMonth(r.month) }, { key: "e", label: "Entries", num: true, render: (r) => r.entries || "–" },
            { key: "a", label: "Amount", num: true, render: (r) => (r.amount ? money(r.amount) : "–") }]}
          foot={["GRAND TOTAL", num(monthly.reduce((a, r) => a + r.entries, 0)), money(monthly.reduce((a, r) => a + r.amount, 0))]} /></div></Card>)}

      {open && <ExpenseForm data={data} open={open} onClose={close} edit={edit} />}
    </>
  );
}

export default function Page() {
  return <Suspense><DataGate>{(d) => <ExpensesPage data={d} />}</DataGate></Suspense>;
}
