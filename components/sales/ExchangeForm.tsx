"use client";
import { ArrowLeftRight, RotateCcw, Search, UserCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Card";
import { ItemPicker, emptyItem, type ItemValue } from "@/components/stock/ItemPicker";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import {
  balanceFor,
  bills,
  costFor,
  customerDirectory,
  isSleeveSplit,
  listItems,
  mrpOptionsFor,
  nextBillNo,
  stockLines,
  type Bill,
} from "@/lib/calc";
import { money, prettyDate, todayISO } from "@/lib/format";
import type { AppData, Sale } from "@/lib/types";

export function ExchangeForm({
  data,
  open,
  onClose,
  sourceBill,
  onBillCreated,
}: {
  data: AppData;
  open: boolean;
  onClose: () => void;
  sourceBill?: Bill | null;
  onBillCreated?: (bill: Bill) => void;
}) {
  const { refresh } = useData();
  const toast = useToast();
  const payModes = listItems(data, "payment");
  const lines = useMemo(() => stockLines(data), [data]);
  const allBills = useMemo(() => bills(data), [data]);
  const existingCustomers = useMemo(() => customerDirectory(data), [data]);

  const [matchedBill, setMatchedBill] = useState<Bill | null>(sourceBill || null);
  const [lookupQuery, setLookupQuery] = useState("");
  const [exchangeDate, setExchangeDate] = useState(sourceBill?.date || todayISO());
  const [billNo, setBillNo] = useState<number>(nextBillNo(data));
  const [customer, setCustomer] = useState(sourceBill?.customer || "");
  const [customerPhone, setCustomerPhone] = useState(sourceBill?.customerPhone || "");

  const initialItem = sourceBill?.items?.[0];

  const [retItem, setRetItem] = useState<ItemValue>(
    initialItem
      ? {
          category: initialItem.category,
          product: initialItem.product,
          size: initialItem.size,
          sleeve: initialItem.sleeve || "",
        }
      : { ...emptyItem }
  );
  const [retQty, setRetQty] = useState<number>(initialItem ? Math.min(1, Number(initialItem.qty) || 1) : 1);
  const [retRate, setRetRate] = useState<number>(initialItem ? Number(initialItem.price) || 0 : 0);

  const [repItem, setRepItem] = useState<ItemValue>(
    initialItem
      ? {
          category: initialItem.category,
          product: initialItem.product,
          size: "",
          sleeve: initialItem.sleeve || "",
        }
      : { ...emptyItem }
  );
  const [repQty, setRepQty] = useState<number>(1);
  const [repMrp, setRepMrp] = useState<number>(initialItem ? Number(initialItem.mrpPrice) || Number(initialItem.price) || 0 : 0);
  const [repRate, setRepRate] = useState<number>(initialItem ? Number(initialItem.price) || 0 : 0);
  const [mode, setMode] = useState(sourceBill?.paymentMode || payModes[0] || "Cash");
  const [saving, setSaving] = useState(false);

  const applyBillToExchange = (b: Bill) => {
    setMatchedBill(b);
    setCustomer(b.customer || "");
    setCustomerPhone(b.customerPhone || "");
    setExchangeDate(b.date || todayISO());
    setMode(b.paymentMode && !/credit/i.test(b.paymentMode) ? b.paymentMode : payModes[0] || "Cash");
    const first = b.items?.[0];
    if (first) {
      setRetItem({
        category: first.category,
        product: first.product,
        size: first.size,
        sleeve: first.sleeve || "",
      });
      setRetQty(Math.min(1, Number(first.qty) || 1));
      setRetRate(Number(first.price) || 0);
      setRepItem({
        category: first.category,
        product: first.product,
        size: "",
        sleeve: first.sleeve || "",
      });
      setRepMrp(Number(first.mrpPrice) || Number(first.price) || 0);
      setRepRate(Number(first.price) || 0);
    }
  };

  // Sync automatically whenever Exchange opens from Bill History or directly
  useEffect(() => {
    if (!open) return;
    setBillNo(nextBillNo(data));
    setLookupQuery("");
    if (sourceBill) {
      applyBillToExchange(sourceBill);
    } else {
      setMatchedBill(null);
      setCustomer("");
      setCustomerPhone("");
      setExchangeDate(todayISO());
      setRetItem({ ...emptyItem });
      setRetQty(1);
      setRetRate(0);
      setRepItem({ ...emptyItem });
      setRepQty(1);
      setRepMrp(0);
      setRepRate(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, sourceBill]);

  // Auto-lookup customer & bill history when typing customer name or mobile number and pressing Enter / matching
  const findAndApplyCustomerHistory = (query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return;
    const cleanDigits = q.replace(/\s+/g, "");

    const foundBill = allBills.find(
      (b) =>
        (cleanDigits.length >= 4 && (b.customerPhone || "").replace(/\s+/g, "").includes(cleanDigits)) ||
        (b.customer && b.customer.toLowerCase().includes(q)) ||
        String(b.billNo) === q
    );
    if (foundBill) {
      applyBillToExchange(foundBill);
      toast(`Loaded Bill #${foundBill.billNo} (${foundBill.customer || foundBill.customerPhone}) · ${prettyDate(foundBill.date)}`);
      return;
    }

    const foundCust = existingCustomers.find(
      (c) =>
        (cleanDigits.length >= 4 && c.phone.replace(/\s+/g, "").includes(cleanDigits)) ||
        c.name.toLowerCase().includes(q)
    );
    if (foundCust) {
      setCustomer(foundCust.name);
      setCustomerPhone(foundCust.phone);
      if (foundCust.lastVisit) setExchangeDate(foundCust.lastVisit);
      toast(`Auto-filled customer: ${foundCust.name}`);
    } else {
      toast("No matching bill found for that customer name or mobile", "err");
    }
  };

  const returnedCredit = Math.max(0, retQty * retRate);
  const replacementAmount = Math.max(0, repQty * repRate);
  const netDifference = replacementAmount - returnedCredit;

  const repStockBal = repItem.size
    ? balanceFor(data, repItem.category, repItem.product, repItem.size, repItem.sleeve)
    : null;

  const repMrpOptions =
    repItem.category && repItem.product
      ? mrpOptionsFor(data, repItem.category, repItem.product, repItem.size, repItem.sleeve)
      : [];

  const handleRepChange = (v: ItemValue) => {
    setRepItem(v);
    if (v.category && v.product) {
      const mrps = mrpOptionsFor(data, v.category, v.product, v.size, v.sleeve);
      if (mrps.length > 0) {
        setRepMrp(mrps[0]);
        if (!repRate) setRepRate(mrps[0]);
      } else {
        const match = lines.find(
          (s) => s.category === v.category && s.product === v.product && (!v.size || s.size === v.size)
        );
        if (match?.salePrice) {
          setRepMrp(match.salePrice);
          if (!repRate) setRepRate(match.salePrice);
        }
      }
    }
  };

  const valid =
    retItem.category &&
    retItem.product &&
    retItem.size &&
    retQty > 0 &&
    repItem.category &&
    repItem.product &&
    repItem.size &&
    repQty > 0;

  async function saveExchange() {
    if (!valid) {
      return toast("Select both returned item and replacement item with valid quantities", "err");
    }
    setSaving(true);
    try {
      const retCost = Math.round(costFor(data, retItem.category, retItem.product, retItem.size) * 100) / 100;
      const repCost = Math.round(costFor(data, repItem.category, repItem.product, repItem.size) * 100) / 100;

      await api.add("stock", {
        date: exchangeDate,
        category: retItem.category,
        product: retItem.product,
        size: String(retItem.size),
        sleeve: isSleeveSplit(data, retItem.category) ? retItem.sleeve : "",
        colour: "",
        qty: retQty,
        purchasePrice: retCost,
        salePrice: retRate,
        remarks: matchedBill
          ? `Exchange return from Bill #${matchedBill.billNo}`
          : `Customer exchange return`,
      });

      const effectiveUnitPrice = repQty > 0 ? netDifference / repQty : 0;
      const netProfit = netDifference - repQty * repCost;
      const effectiveCostPerPc = repQty > 0 ? Math.round(((netDifference - netProfit) / repQty) * 100) / 100 : repCost;

      const saleRow: Sale = {
        date: exchangeDate,
        billNo,
        customer: customer.trim(),
        customerPhone: customerPhone.trim(),
        category: repItem.category,
        product: repItem.product,
        size: String(repItem.size),
        sleeve: isSleeveSplit(data, repItem.category) ? repItem.sleeve : "",
        qty: repQty,
        mrpPrice: repMrp || repRate,
        basePrice: repRate,
        price: Math.round(effectiveUnitPrice * 100) / 100,
        paymentMode: netDifference === 0 ? "Exchange (Even)" : mode,
        costPerPc: effectiveCostPerPc,
        remarks: `Exchanged for ${retItem.product} (${retItem.size}) × ${retQty}${
          matchedBill ? ` [Ref Bill #${matchedBill.billNo}]` : ""
        }`,
      };

      const res = await api.add("sales", saleRow);
      await refresh();
      toast(
        netDifference > 0
          ? `Exchange Bill #${billNo} saved · Collect ${money(netDifference)}`
          : netDifference < 0
          ? `Exchange Bill #${billNo} saved · Refund ${money(Math.abs(netDifference))}`
          : `Exchange Bill #${billNo} saved · Even exchange`
      );

      const createdBill: Bill = {
        key: `${exchangeDate}|${billNo}`,
        date: exchangeDate,
        billNo,
        customer: customer.trim(),
        customerPhone: customerPhone.trim(),
        paymentMode: saleRow.paymentMode,
        items: [
          {
            ...saleRow,
            id: res.ids?.[0] || 1,
            price: repRate,
            remarks: `Exchange: Returned ${retItem.product} (${retItem.size}) × ${retQty} (Credit ${money(returnedCredit)})`,
          },
        ],
        mrpTotal: (repMrp || repRate) * repQty,
        subtotalBeforeRoundOff: repRate * repQty,
        roundOff: Math.round((repRate * repQty - netDifference) * 100) / 100,
        total: netDifference,
        profit: netProfit,
      };

      onClose();
      if (onBillCreated) onBillCreated(createdBill);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={matchedBill ? `Exchange — Ref Bill #${matchedBill.billNo}` : "Customer Item Exchange"}
      footer={
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-zinc-500">
              {netDifference > 0
                ? "Customer Pays Extra"
                : netDifference < 0
                ? "Refund to Customer"
                : "Even Exchange"}
            </div>
            <div
              className={`text-xl font-extrabold tabular ${
                netDifference > 0
                  ? "text-brand-600 dark:text-brand-400"
                  : netDifference < 0
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {netDifference < 0 ? `-${money(Math.abs(netDifference))}` : money(netDifference)}
            </div>
          </div>
          <Button size="lg" onClick={saveExchange} disabled={saving || !valid}>
            {saving ? "Saving…" : "Complete Exchange"}
          </Button>
        </div>
      }
    >
      {/* Quick Bill History Lookup by Customer Name or Mobile (press Enter to auto-reflect customer & date) */}
      <div className="mb-4 rounded-2xl bg-zinc-50 p-3 ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
          <UserCheck size={14} className="text-brand-600" />
          Find Bill by Customer Name or Mobile (Press Enter)
        </label>
        <div className="flex gap-2">
          <Input
            list="exchange-bill-lookup"
            value={lookupQuery}
            onChange={(e) => setLookupQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                findAndApplyCustomerHistory(lookupQuery);
              }
            }}
            placeholder="Type customer name, mobile or bill no & press Enter…"
          />
          <datalist id="exchange-bill-lookup">
            {allBills.slice(0, 30).map((b) => (
              <option key={b.key} value={b.customerPhone || b.customer || String(b.billNo)}>
                {`Bill #${b.billNo} · ${b.customer || "Walk-in"} (${prettyDate(b.date)})`}
              </option>
            ))}
          </datalist>
          <Button type="button" size="sm" variant="secondary" onClick={() => findAndApplyCustomerHistory(lookupQuery)}>
            <Search size={15} /> Load
          </Button>
        </div>
      </div>

      {matchedBill && (
        <div className="mb-4 rounded-2xl bg-amber-50/80 p-3 text-xs text-amber-950 ring-1 ring-amber-200 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900">
          <div className="font-bold">
            Original Bill #{matchedBill.billNo} · Purchase Date: {prettyDate(matchedBill.date)}
          </div>
          <div className="mt-0.5">
            Items bought: {matchedBill.items.map((i) => `${i.product} (${i.size}) × ${i.qty} @ ${money(i.price)}`).join(", ")}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Bill / Exchange Date">
          <Input type="date" value={exchangeDate} onChange={(e) => setExchangeDate(e.target.value)} />
        </Field>
        <Field label="New Exchange Bill No">
          <Input type="number" inputMode="numeric" value={billNo} onChange={(e) => setBillNo(Number(e.target.value))} />
        </Field>
        <Field label="Customer Name (Enter to auto-fill)">
          <Input
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && customer.trim()) {
                e.preventDefault();
                findAndApplyCustomerHistory(customer);
              }
            }}
            placeholder="Customer name"
          />
        </Field>
        <Field label="Customer Mobile (Enter to auto-fill)">
          <Input
            type="tel"
            inputMode="tel"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && customerPhone.trim()) {
                e.preventDefault();
                findAndApplyCustomerHistory(customerPhone);
              }
            }}
            placeholder="Mobile number"
          />
        </Field>
      </div>

      {/* Step 1: Returned Item (goes back into stock) */}
      <div className="mt-4 rounded-2xl bg-zinc-50 p-3.5 ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-sm font-bold text-amber-700 dark:text-amber-400">
            <RotateCcw size={16} /> 1. Returned by Customer (+Stock)
          </span>
          <Badge tone="brand">Credit: {money(returnedCredit)}</Badge>
        </div>
        {matchedBill && matchedBill.items.length > 1 && (
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {matchedBill.items.map((it, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setRetItem({
                    category: it.category,
                    product: it.product,
                    size: it.size,
                    sleeve: it.sleeve || "",
                  });
                  setRetQty(Math.min(1, Number(it.qty) || 1));
                  setRetRate(Number(it.price) || 0);
                }}
                className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold ring-1 ring-zinc-200 hover:bg-amber-50 dark:bg-zinc-900 dark:ring-zinc-700"
              >
                {it.product} ({it.size}) · {money(it.price)}
              </button>
            ))}
          </div>
        )}
        <ItemPicker data={data} value={retItem} onChange={setRetItem} allowQuickCreate={false} />
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label="Returned Qty (pcs)">
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              value={retQty || ""}
              onChange={(e) => setRetQty(Math.max(1, Number(e.target.value)))}
            />
          </Field>
          <Field label="Credit Value / pc (₹)">
            <Input
              type="number"
              inputMode="decimal"
              value={retRate || ""}
              onChange={(e) => setRetRate(Math.max(0, Number(e.target.value)))}
            />
          </Field>
        </div>
      </div>

      {/* Step 2: Replacement Item (deducted from stock) */}
      <div className="mt-4 rounded-2xl bg-zinc-50 p-3.5 ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-sm font-bold text-brand-700 dark:text-brand-400">
            <ArrowLeftRight size={16} /> 2. Replacement Given (−Stock)
          </span>
          {repStockBal !== null && (
            <Badge tone={repStockBal - repQty < 0 ? "bad" : "good"}>In stock: {repStockBal}</Badge>
          )}
        </div>

        <ItemPicker data={data} value={repItem} onChange={handleRepChange} allowQuickCreate={false} />
        <div className="mt-3 grid grid-cols-2 gap-3">
          {repMrpOptions.length > 0 && (
            <Field label="Select Replacement MRP">
              <Select
                value={repMrpOptions.includes(repMrp) ? String(repMrp) : "custom"}
                options={[
                  ...repMrpOptions.map((m) => ({ value: String(m), label: `${money(m)} (MRP)` })),
                  { value: "custom", label: "Custom MRP" },
                ]}
                onChange={(e) => {
                  if (e.target.value !== "custom") {
                    const val = Number(e.target.value);
                    setRepMrp(val);
                    setRepRate(val);
                  }
                }}
              />
            </Field>
          )}
          <Field label="Replacement Qty (pcs)">
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              value={repQty || ""}
              onChange={(e) => setRepQty(Math.max(1, Number(e.target.value)))}
            />
          </Field>
          <Field label="Replacement Price / pc (₹)" className={repMrpOptions.length > 0 ? "col-span-2" : ""}>
            <Input
              type="number"
              inputMode="decimal"
              value={repRate || ""}
              onChange={(e) => setRepRate(Math.max(0, Number(e.target.value)))}
            />
          </Field>
        </div>
      </div>

      {/* Payment mode for net difference */}
      {netDifference !== 0 && (
        <Field label={netDifference > 0 ? "Extra Amount Collected Via" : "Refund Given Via"} className="mt-4">
          <div className="flex flex-wrap gap-1.5">
            {payModes
              .filter((p) => !/credit/i.test(p))
              .map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setMode(p)}
                  className={`h-10 rounded-xl px-3.5 text-sm font-semibold ring-1 ${
                    mode === p
                      ? "bg-brand-600 text-white ring-brand-600"
                      : "bg-white ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-700"
                  }`}
                >
                  {p}
                </button>
              ))}
          </div>
        </Field>
      )}
    </Sheet>
  );
}
