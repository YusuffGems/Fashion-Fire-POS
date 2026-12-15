"use client";
import { FileText, HandCoins, Pencil, Plus, Trash2 } from "lucide-react";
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
import { PurchaseForm } from "@/components/parties/PurchaseForm";
import { PaymentForm } from "@/components/parties/PaymentForm";
import { LedgerReconciliationView } from "@/components/parties/LedgerReconciliationView";
import { api, useData } from "@/lib/api";
import { partyMonthly, partySummary, paymentsWithBalance } from "@/lib/calc";
import { currentMonth, fyLabel, money, num, prettyDate, prettyMonth } from "@/lib/format";
import type { AppData, Collection, PartyBill, PartyPayment, WithId } from "@/lib/types";

function PartiesPage({ data }: { data: AppData }) {
  const params = useSearchParams();
  const router = useRouter();
  const { refresh } = useData();
  const toast = useToast();
  const [tab, setTab] = useState<"summary" | "bills" | "payments" | "month">("summary");
  const [selectedPartyLedger, setSelectedPartyLedger] = useState<string | null>(null);
  const [month, setMonth] = useState(currentMonth());
  const [editBill, setEditBill] = useState<WithId<PartyBill> | null>(null);
  const [editPay, setEditPay] = useState<WithId<PartyPayment> | null>(null);
  const [payFor, setPayFor] = useState<string | undefined>();
  const buyOpen = params.get("buy") === "1" || !!editBill;
  const payOpen = params.get("pay") === "1" || !!editPay;
  const close = () => {
    setEditBill(null);
    setEditPay(null);
    setPayFor(undefined);
    router.replace("/parties");
  };

  const rows = partySummary(data);
  const pays = paymentsWithBalance(data).reverse();
  const billsList = [...data.partyBills].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const monthly = partyMonthly(data, month);
  const tot = rows.reduce((a, r) => ({ p: a.p + r.purchase, d: a.d + r.paid, o: a.o + r.outstanding }), { p: 0, d: 0, o: 0 });
  const paidThisMonth = data.partyPayments.filter((p) => p.date.startsWith(month)).reduce((a, p) => a + Number(p.amount), 0);

  async function del(c: Collection, id: number) {
    if (!confirm("Delete this entry?")) return;
    try {
      await api.remove(c, id);
      await refresh();
      toast("Deleted");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  const exportTables = () => [
    {
      title: "Party-wise Dues",
      head: ["Party", "Phone", "Market", "Bills", "Total Purchase", "Paid", "Outstanding", "Last Payment"],
      numeric: [3, 4, 5, 6],
      rows: rows.map((r) => [r.party, r.phone, r.market, r.bills, money(r.purchase), money(r.paid), money(r.outstanding), prettyDate(r.lastPayment)]),
      foot: ["TOTAL", "", "", rows.reduce((a, r) => a + r.bills, 0), money(tot.p), money(tot.d), money(tot.o), ""],
    },
    {
      title: "Party Master — Purchases",
      head: ["Date", "Party", "Bill No", "Amount", "Phone", "Market"],
      numeric: [3],
      rows: [...billsList].reverse().map((b) => [prettyDate(b.date), b.party, b.billNo, money(b.amount), b.phone, b.market]),
      foot: ["TOTAL", "", "", money(tot.p), "", ""],
    },
    {
      title: "Party Ledger — Payments",
      head: ["Date", "Party", "Amount Paid", "Mode", "Outstanding After"],
      numeric: [2, 4],
      rows: [...pays].reverse().map((p) => [prettyDate(p.date), p.party, money(p.amount), p.paymentMode, money(p.outstandingAfter)]),
      foot: ["TOTAL", "", money(tot.d), "", ""],
    },
    {
      title: `Month-wise — ${fyLabel(month)}`,
      head: ["Month", "Purchases", "Payments", "Outstanding at Month End"],
      numeric: [1, 2, 3],
      rows: monthly.map((m) => [prettyMonth(m.month), money(m.purchases), money(m.payments), money(m.outstanding)]),
      foot: ["GRAND TOTAL", money(monthly.reduce((a, m) => a + m.purchases, 0)), money(monthly.reduce((a, m) => a + m.payments, 0)), ""],
    },
  ];

  return (
    <>
      <PageHeader
        title="Parties & Dues"
        subtitle="Bazaar purchases, payments and what is still to pay"
        actions={
          <>
            <ExportButtons build={exportTables} fileName="fashion-fire-parties" />
            <Button size="sm" variant="secondary" onClick={() => router.push("/parties?buy=1")}>
              <Plus size={16} />Purchase
            </Button>
            <Button size="sm" onClick={() => router.push("/parties?pay=1")}>
              <HandCoins size={16} />Pay
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Parties" value={num(rows.length)} />
        <Stat label="Total purchase" value={money(tot.p)} />
        <Stat label="Total paid" value={money(tot.d)} tone="good" />
        <Stat label="Outstanding" value={money(tot.o)} tone={tot.o > 0 ? "bad" : "default"} />
      </div>

      <div className="mb-3">
        <Tabs
          value={tab}
          onChange={(v) => {
            setTab(v);
            setSelectedPartyLedger(null);
          }}
          tabs={[
            { value: "summary", label: "Dues" },
            { value: "bills", label: "Purchases" },
            { value: "payments", label: "Payments" },
            { value: "month", label: "Month-wise" },
          ]}
        />
      </div>

      {tab === "summary" &&
        (selectedPartyLedger ? (
          <LedgerReconciliationView
            data={data}
            initialParty={selectedPartyLedger}
            onBackToDues={() => setSelectedPartyLedger(null)}
          />
        ) : rows.length === 0 ? (
          <Empty title="No parties yet">Tap “Purchase” to add your first bazaar bill.</Empty>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {rows.map((r) => {
              const pct = r.purchase ? Math.min(100, (r.paid / r.purchase) * 100) : 0;
              return (
                <Card key={r.party} className="cursor-pointer transition hover:ring-brand-400">
                  <div
                    onClick={() => setSelectedPartyLedger(r.party)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setSelectedPartyLedger(r.party);
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold">{r.party}</div>
                        <div className="text-xs text-zinc-500">
                          {[r.phone, r.market].filter(Boolean).join(" · ") || `${r.bills} bill(s)`}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-zinc-500">Outstanding</div>
                        <div className={`text-lg font-bold tabular ${r.outstanding > 0 ? "text-red-600" : "text-emerald-600"}`}>
                          {money(r.outstanding)}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 h-2 rounded-full bg-zinc-100 dark:bg-zinc-800">
                      <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-zinc-500">
                      <span>Paid {money(r.paid)} of {money(r.purchase)} ({Math.round(pct)}%)</span>
                      <span>Last paid {prettyDate(r.lastPayment) || "–"}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="flex-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPartyLedger(r.party);
                      }}
                    >
                      <FileText size={15} /> Ledger & PDF
                    </Button>
                    {r.outstanding > 0 && (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPayFor(r.party);
                          router.push("/parties?pay=1");
                        }}
                      >
                        <HandCoins size={15} /> Pay {r.party}
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        ))}

      {tab === "bills" &&
        (billsList.length === 0 ? (
          <Empty title="No purchases yet" />
        ) : (
          <div className="space-y-2">
            {billsList.map((b) => (
              <Card key={b.id} pad={false}>
                <div className="flex items-center justify-between gap-2 p-3.5">
                  <div className="min-w-0">
                    <div className="font-medium">{b.party}</div>
                    <div className="text-xs text-zinc-500">
                      {prettyDate(b.date)} · Bill {b.billNo || "–"}{b.market ? ` · ${b.market}` : ""}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <b className="tabular">{money(b.amount)}</b>
                    <button onClick={() => setEditBill(b)} className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Edit">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => del("partyBills", b.id)} className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950" aria-label="Delete">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ))}

      {tab === "payments" &&
        (pays.length === 0 ? (
          <Empty title="No payments yet" />
        ) : (
          <div className="space-y-2">
            {pays.map((p) => (
              <Card key={p.id} pad={false}>
                <div className="flex items-center justify-between gap-2 p-3.5">
                  <div className="min-w-0">
                    <div className="font-medium">{p.party}</div>
                    <div className="text-xs text-zinc-500">
                      {prettyDate(p.date)} · {p.paymentMode} · balance after <b className="text-red-600">{money(p.outstandingAfter)}</b>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <b className="tabular text-emerald-600">{money(p.amount)}</b>
                    <button onClick={() => setEditPay(p)} className="rounded-lg p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Edit">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => del("partyPayments", p.id)} className="rounded-lg p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950" aria-label="Delete">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ))}

      {tab === "month" && (
        <Card title={fyLabel(month)} action={<MonthPicker value={month} onChange={setMonth} label={fyLabel(month)} />}>
          <p className="mb-3 text-xs text-zinc-500">
            Outstanding at month end is a running balance: unpaid dues carry forward until you pay them. Paid in {prettyMonth(month)}:{" "}
            <b>{money(paidThisMonth)}</b>
          </p>
          <Table
            dense
            rowKey={(r) => r.month}
            rows={monthly}
            cols={[
              { key: "m", label: "Month", render: (r) => prettyMonth(r.month) },
              { key: "p", label: "Purchases", num: true, render: (r) => (r.purchases ? money(r.purchases) : "–") },
              { key: "y", label: "Payments", num: true, render: (r) => (r.payments ? money(r.payments) : "–") },
              { key: "o", label: "Outstanding", num: true, render: (r) => <b>{r.outstanding ? money(r.outstanding) : "–"}</b> },
            ]}
            foot={["GRAND TOTAL", money(monthly.reduce((a, m) => a + m.purchases, 0)), money(monthly.reduce((a, m) => a + m.payments, 0)), ""]}
          />
        </Card>
      )}

      {buyOpen && <PurchaseForm data={data} open={buyOpen} onClose={close} edit={editBill} />}
      {payOpen && <PaymentForm data={data} open={payOpen} onClose={close} edit={editPay} party={payFor} />}
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <DataGate>{(d) => <PartiesPage data={d} />}</DataGate>
    </Suspense>
  );
}
