"use client";
import { ChevronDown, ReceiptText, Repeat, Search, Share2, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge, Card, Empty, Stat } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { MonthPicker } from "@/components/ui/MonthPicker";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import { shareBillOnWhatsApp } from "@/lib/billReceipt";
import { bills, saleAmount, saleProfit, type Bill } from "@/lib/calc";
import { currentMonth, getShopProfile, money, num, prettyDate } from "@/lib/format";
import type { AppData } from "@/lib/types";

export function SalesList({
  data,
  month,
  setMonth,
  onViewBill,
  onExchangeBill,
}: {
  data: AppData;
  month: string;
  setMonth: (m: string) => void;
  onViewBill?: (b: Bill) => void;
  onExchangeBill?: (b: Bill) => void;
}) {
  const { refresh } = useData();
  const toast = useToast();
  const shop = getShopProfile(data);
  const [q, setQ] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);

  const list = useMemo(
    () =>
      bills(data)
        .filter((b) => b.date.startsWith(month))
        .filter((b) => {
          if (!q) return true;
          const t = q.toLowerCase();
          return (
            String(b.billNo).includes(t) ||
            b.customer.toLowerCase().includes(t) ||
            (b.customerPhone || "").toLowerCase().includes(t) ||
            b.paymentMode.toLowerCase().includes(t) ||
            b.items.some((i) => `${i.category} ${i.product} ${i.size}`.toLowerCase().includes(t))
          );
        }),
    [data, month, q]
  );

  const monthSales = data.sales.filter((s) => s.date.startsWith(month));
  const total = monthSales.reduce((a, s) => a + saleAmount(s), 0);
  const profit = monthSales.reduce((a, s) => a + saleProfit(data, s), 0);

  async function removeItem(id: number) {
    if (!confirm("Delete this item from the bill? Stock will be added back.")) return;
    try {
      await api.remove("sales", id);
      await refresh();
      toast("Deleted");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <MonthPicker value={month} onChange={setMonth} />
        {month !== currentMonth() && (
          <button className="text-sm font-medium text-brand-600" onClick={() => setMonth(currentMonth())}>
            This month
          </button>
        )}
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Sales" value={money(total)} tone="brand" />
        <Stat label="Profit" value={money(profit)} tone="good" />
        <Stat label="Bills" value={num(list.length)} />
        <Stat label="Pieces Sold" value={num(monthSales.reduce((a, s) => a + s.qty, 0))} />
      </div>
      <div className="relative mb-3">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <Input
          className="pl-9"
          placeholder="Search bill no, client name, mobile, Cash/GPay/Card, product…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {list.length === 0 ? (
        <Empty title="No bills in this month">Tap New Bill to create and share an invoice.</Empty>
      ) : (
        <div className="space-y-2.5">
          {list.map((b) => {
            const open = openKey === b.key;
            return (
              <Card key={b.key} pad={false}>
                <div className="flex items-center justify-between gap-2 p-3.5">
                  <button className="min-w-0 flex-1 text-left" onClick={() => setOpenKey(open ? null : b.key)}>
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                      <span>Bill #{b.billNo}</span>
                      {b.customer && <span className="font-normal text-zinc-600 dark:text-zinc-300">· {b.customer}</span>}
                      {b.customerPhone && (
                        <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {b.customerPhone}
                        </span>
                      )}
                      <Badge tone="default">{b.paymentMode}</Badge>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-zinc-500">
                      {prettyDate(b.date)} · {b.items.map((i) => `${i.product} (${i.size})`).join(", ")}
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {onViewBill && (
                      <button
                        type="button"
                        onClick={() => onViewBill(b)}
                        className="inline-flex h-9 items-center gap-1 rounded-xl bg-brand-50 px-2.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:bg-brand-900/30 dark:text-brand-300"
                        title="View & Share Final Bill"
                      >
                        <ReceiptText size={14} /> Bill
                      </button>
                    )}
                    {onExchangeBill && (
                      <button
                        type="button"
                        onClick={() => onExchangeBill(b)}
                        className="inline-flex h-9 items-center gap-1 rounded-xl bg-amber-50 px-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300"
                        title="Exchange Item from Bill"
                      >
                        <Repeat size={14} /> Exchange
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => shareBillOnWhatsApp(b, shop)}
                      className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300"
                      title="Share on WhatsApp"
                      aria-label="Share on WhatsApp"
                    >
                      <Share2 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenKey(open ? null : b.key)}
                      className="flex items-center gap-1 pl-1"
                    >
                      <span className="font-bold tabular">{money(b.total)}</span>
                      <ChevronDown size={18} className={`transition ${open ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                </div>
                {open && (
                  <ul className="divide-y divide-zinc-100 border-t border-zinc-100 px-4 dark:divide-zinc-800 dark:border-zinc-800">
                    {b.items.map((i) => (
                      <li key={i.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                        <div>
                          <div className="font-medium">
                            {i.product} · {i.size}
                            {i.sleeve ? ` · ${i.sleeve}` : ""}
                          </div>
                          <div className="text-xs text-zinc-500">
                            {i.category} · {i.qty} × {money(i.price)} · profit{" "}
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              {money(saleProfit(data, i))}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="tabular font-semibold">{money(saleAmount(i))}</span>
                          <button
                            onClick={() => removeItem(i.id)}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                            aria-label="Delete item"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
