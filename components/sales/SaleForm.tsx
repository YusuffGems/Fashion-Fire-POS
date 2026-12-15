"use client";
import { ClipboardList, IndianRupee, Minus, Plus, Tag, Trash2, UserCheck } from "lucide-react";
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
  costFor,
  customerDirectory,
  isSleeveSplit,
  listItems,
  mrpOptionsFor,
  nextBillNo,
  type Bill,
} from "@/lib/calc";
import { money, todayISO } from "@/lib/format";
import type { AppData, Sale } from "@/lib/types";

type Line = ItemValue & { qty: number; mrpPrice: number; price: number };
const blankLine = (): Line => ({ ...emptyItem, qty: 1, mrpPrice: 0, price: 0 });

export function SaleForm({
  data,
  open,
  onClose,
  onBillCreated,
}: {
  data: AppData;
  open: boolean;
  onClose: () => void;
  onBillCreated?: (bill: Bill) => void;
}) {
  const { refresh } = useData();
  const toast = useToast();
  const payModes = listItems(data, "payment");
  const existingCustomers = useMemo(() => customerDirectory(data), [data]);

  const [date, setDate] = useState(todayISO());
  const [billNo, setBillNo] = useState<number>(nextBillNo(data));
  const [customer, setCustomer] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [saveCustomerToBook, setSaveCustomerToBook] = useState(true);
  const [mode, setMode] = useState(payModes[0] ?? "Cash");
  const [lines, setLines] = useState<Line[]>([blankLine()]);
  const [useFixedFinalTotal, setUseFixedFinalTotal] = useState(false);
  const [fixedFinalTotal, setFixedFinalTotal] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setDate(todayISO());
      setBillNo(nextBillNo(data));
      setUseFixedFinalTotal(false);
      setFixedFinalTotal(0);
    }
  }, [open, data]);

  const rawSellingSubtotal = lines.reduce((a, l) => a + l.qty * (Number(l.price) || 0), 0);
  const finalBillTotal = useFixedFinalTotal && fixedFinalTotal >= 0 ? fixedFinalTotal : rawSellingSubtotal;
  const roundOffDiff = Math.round((rawSellingSubtotal - finalBillTotal) * 100) / 100;
  const totalActualMrp = lines.reduce(
    (a, l) => a + l.qty * ((Number(l.mrpPrice) > 0 ? Number(l.mrpPrice) : Number(l.price)) || 0),
    0
  );

  const computedSummaryRows = useMemo(() => {
    return lines
      .filter((l) => l.category || l.product)
      .map((l, idx) => {
        const unitMrp = Number(l.mrpPrice) > 0 ? Number(l.mrpPrice) : Number(l.price) || 0;
        const unitRate = Number(l.price) || 0;
        return {
          idx: idx + 1,
          product: l.product || "Item",
          category: l.category,
          size: l.size || "—",
          sleeve: l.sleeve || "",
          unitMrp,
          qty: l.qty,
          unitRate,
          lineAmount: l.qty * unitRate,
          lineMrpTotal: l.qty * unitMrp,
        };
      });
  }, [lines]);

  const setLine = (i: number, p: Partial<Line>) =>
    setLines((ls) =>
      ls.map((l, j) => {
        if (j !== i) return l;
        const n = { ...l, ...p };
        if (p.category !== undefined || p.product !== undefined || p.size !== undefined || p.sleeve !== undefined) {
          if (n.category && n.product) {
            const mrps = mrpOptionsFor(data, n.category, n.product, n.size, n.sleeve);
            if (mrps.length === 1) {
              n.mrpPrice = mrps[0];
              n.price = mrps[0];
            } else if (mrps.length > 1) {
              if (!mrps.includes(n.mrpPrice)) {
                n.mrpPrice = mrps[0];
                n.price = mrps[0];
              }
            } else if (p.category !== undefined || p.product !== undefined) {
              n.mrpPrice = 0;
              n.price = 0;
            }
          }
        }
        return n;
      })
    );

  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);
    const clean = val.replace(/\s+/g, "");
    if (clean.length >= 6) {
      const matched = existingCustomers.find((c) => c.phone.replace(/\s+/g, "") === clean);
      if (matched && !customer) {
        setCustomer(matched.name);
      }
    }
  };

  const reset = () => {
    setLines([blankLine()]);
    setCustomer("");
    setCustomerPhone("");
    setUseFixedFinalTotal(false);
    setFixedFinalTotal(0);
    setDate(todayISO());
    setBillNo(nextBillNo(data) + 1);
  };

  const valid = lines.every((l) => l.category && l.product && l.size && l.qty > 0 && l.price >= 0);

  async function save() {
    if (!valid) return toast("Select category, product, size, qty and price for every item", "err");
    setSaving(true);
    try {
      const cleanPhone = customerPhone.trim();
      const cleanName = customer.trim();
      const billDate = date || todayISO();

      const scale =
        useFixedFinalTotal && rawSellingSubtotal > 0 ? finalBillTotal / rawSellingSubtotal : 1;

      const rows: Sale[] = lines.map((l, idx) => {
        const unitMrp = Number(l.mrpPrice) > 0 ? Number(l.mrpPrice) : Number(l.price) || 0;
        const unitBase = Number(l.price) || 0;
        let unitFinal = unitBase;
        if (useFixedFinalTotal) {
          if (rawSellingSubtotal > 0) {
            unitFinal = Math.round(unitBase * scale * 100) / 100;
          } else if (idx === 0 && l.qty > 0) {
            unitFinal = Math.round((finalBillTotal / l.qty) * 100) / 100;
          }
        }
        return {
          date: billDate,
          billNo,
          customer: cleanName,
          customerPhone: cleanPhone,
          category: l.category,
          product: l.product,
          size: l.size,
          sleeve: isSleeveSplit(data, l.category) ? l.sleeve : "",
          qty: l.qty,
          mrpPrice: unitMrp,
          basePrice: unitBase,
          price: unitFinal,
          paymentMode: mode,
          costPerPc: Math.round(costFor(data, l.category, l.product, l.size) * 100) / 100,
          remarks:
            useFixedFinalTotal && roundOffDiff !== 0
              ? `Round-Off / Bargain: ${roundOffDiff > 0 ? "-" : "+"}${money(Math.abs(roundOffDiff))}`
              : "",
        };
      });

      const res = await api.add("sales", rows);

      if (saveCustomerToBook && (cleanPhone || cleanName)) {
        const alreadyExists = (data.customers || []).some(
          (c) =>
            (cleanPhone && c.phone.replace(/\s+/g, "") === cleanPhone.replace(/\s+/g, "")) ||
            (!cleanPhone && cleanName && c.name.toLowerCase() === cleanName.toLowerCase())
        );
        if (!alreadyExists) {
          await api.add("customers", {
            name: cleanName || "Customer",
            phone: cleanPhone,
            notes: "",
            createdAt: billDate,
          });
        }
      }

      await refresh();
      const computedSellingTotal = rows.reduce((a, r) => a + r.qty * r.price, 0);
      const computedBaseTotal = rows.reduce((a, r) => a + r.qty * (r.basePrice ?? r.price), 0);
      const computedMrpTotal = rows.reduce((a, r) => a + r.qty * (r.mrpPrice || r.price), 0);
      toast(`Bill #${billNo} saved · ${money(computedSellingTotal)}`);

      const createdBill: Bill = {
        key: `${billDate}|${billNo}`,
        date: billDate,
        billNo,
        customer: cleanName,
        customerPhone: cleanPhone,
        paymentMode: mode,
        items: rows.map((r, idx) => ({ ...r, id: res.ids?.[idx] || idx + 1 })),
        mrpTotal: computedMrpTotal,
        subtotalBeforeRoundOff: computedBaseTotal,
        roundOff: Math.round((computedBaseTotal - computedSellingTotal) * 100) / 100,
        total: computedSellingTotal,
        profit: rows.reduce((a, r) => a + r.qty * (r.price - (r.costPerPc || 0)), 0),
      };

      reset();
      onClose();
      if (onBillCreated) onBillCreated(createdBill);
    } catch (e) {
      toast((e as Error).message || "Save failed", "err");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="New Client Billing"
      footer={
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <span>MRP Total: <b className="tabular">{money(totalActualMrp)}</b></span>
              <span>·</span>
              <span className="font-semibold text-brand-600 dark:text-brand-400">Final Bill Total</span>
            </div>
            <div className="text-xl font-extrabold text-brand-600 tabular dark:text-brand-400">
              {money(finalBillTotal)}
            </div>
          </div>
          <Button size="lg" onClick={save} disabled={saving || !valid}>
            {saving ? "Generating Bill…" : "Generate & Share Bill"}
          </Button>
        </div>
      }
    >
      {/* Bill Header & Client Details */}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Bill Date (Today or Past Date)">
          <Input type="date" value={date || todayISO()} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Bill No">
          <Input type="number" inputMode="numeric" value={billNo} onChange={(e) => setBillNo(Number(e.target.value))} />
        </Field>

        <Field label="Client Mobile No (for WhatsApp & Save)">
          <Input
            type="tel"
            inputMode="tel"
            list="ff-customer-phones"
            value={customerPhone}
            onChange={(e) => handlePhoneChange(e.target.value)}
            placeholder="e.g. 9876543210"
          />
          <datalist id="ff-customer-phones">
            {existingCustomers
              .filter((c) => c.phone)
              .map((c) => (
                <option key={c.phone} value={c.phone}>
                  {c.name}
                </option>
              ))}
          </datalist>
        </Field>

        <Field label="Client Name">
          <Input
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
            placeholder="e.g. Ravi Kumar"
          />
        </Field>

        {(customerPhone || customer) && (
          <label className="col-span-2 flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <input
              type="checkbox"
              checked={saveCustomerToBook}
              onChange={(e) => setSaveCustomerToBook(e.target.checked)}
              className="h-4 w-4 accent-brand-600"
            />
            <UserCheck size={14} className="text-brand-600" />
            Save client mobile number to Customer Directory
          </label>
        )}
      </div>

      {/* Item Lines with MRP, Quantity, Rate & Amount */}
      {lines.map((l, i) => {
        const bal = l.size ? balanceFor(data, l.category, l.product, l.size, l.sleeve) : null;
        const mrpOptions =
          l.category && l.product ? mrpOptionsFor(data, l.category, l.product, l.size, l.sleeve) : [];
        const unitMrp = Number(l.mrpPrice) > 0 ? Number(l.mrpPrice) : Number(l.price) || 0;
        const unitRate = Number(l.price) || 0;
        const lineAmt = l.qty * unitRate;

        return (
          <div key={i} className="mt-4 rounded-2xl bg-zinc-50 p-3.5 ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-bold">Item {i + 1}</span>
              <div className="flex items-center gap-2">
                {bal !== null && (
                  <Badge tone={bal - l.qty < 0 ? "bad" : bal < 10 ? "brand" : "good"}>
                    In stock: {bal}
                  </Badge>
                )}
                {lines.length > 1 && (
                  <button
                    onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                    className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                    aria-label="Remove item"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>

            <ItemPicker data={data} value={l} onChange={(v) => setLine(i, v)} allowQuickCreate />

            {l.category && l.product && (
              <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    <Tag size={13} className="text-brand-600" />
                    MRP · Quantity · Rate · Amount
                  </span>
                  {mrpOptions.length > 1 && (
                    <Badge tone="brand">{mrpOptions.length} MRPs in Stock</Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label={
                      mrpOptions.length > 1
                        ? "MRP / pc (Dropdown)"
                        : "MRP / pc (₹)"
                    }
                  >
                    {mrpOptions.length > 0 ? (
                      <Select
                        value={mrpOptions.includes(l.mrpPrice) ? String(l.mrpPrice) : "custom"}
                        options={[
                          ...mrpOptions.map((m) => ({
                            value: String(m),
                            label: `${money(m)} (MRP)`,
                          })),
                          { value: "custom", label: "Custom MRP…" },
                        ]}
                        onChange={(e) => {
                          if (e.target.value === "custom") {
                            setLine(i, { mrpPrice: 0 });
                          } else {
                            const chosen = Number(e.target.value);
                            setLine(i, { mrpPrice: chosen, price: chosen });
                          }
                        }}
                      />
                    ) : (
                      <Input
                        type="number"
                        inputMode="decimal"
                        value={l.mrpPrice || ""}
                        placeholder="MRP (₹)"
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setLine(i, { mrpPrice: val, price: l.price || val });
                        }}
                      />
                    )}
                  </Field>

                  <Field label="Rate / pc (₹)">
                    <Input
                      type="number"
                      inputMode="decimal"
                      value={l.price || ""}
                      placeholder="Rate per pc"
                      onChange={(e) => setLine(i, { price: Number(e.target.value) })}
                      className="font-bold text-brand-700 dark:text-brand-400"
                    />
                  </Field>

                  {mrpOptions.length > 0 && !mrpOptions.includes(l.mrpPrice) && (
                    <Field label="Enter Custom MRP (₹)" className="col-span-2">
                      <Input
                        type="number"
                        inputMode="decimal"
                        value={l.mrpPrice || ""}
                        placeholder="e.g. 899"
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setLine(i, { mrpPrice: val, price: l.price || val });
                        }}
                      />
                    </Field>
                  )}

                  <Field label="Quantity (pcs)">
                    <div className="flex h-11 items-center rounded-xl bg-zinc-50 ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-700">
                      <button
                        type="button"
                        className="grid h-11 w-10 place-items-center"
                        onClick={() => setLine(i, { qty: Math.max(1, l.qty - 1) })}
                        aria-label="Less"
                      >
                        <Minus size={15} />
                      </button>
                      <input
                        type="number"
                        inputMode="numeric"
                        className="w-full bg-transparent text-center text-[15px] font-semibold outline-none"
                        value={l.qty}
                        onChange={(e) => setLine(i, { qty: Math.max(0, Number(e.target.value)) })}
                      />
                      <button
                        type="button"
                        className="grid h-11 w-10 place-items-center"
                        onClick={() => setLine(i, { qty: l.qty + 1 })}
                        aria-label="More"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </Field>

                  <Field label="Amount (Qty × Rate)">
                    <div className="flex h-11 items-center justify-end rounded-xl bg-brand-50/70 px-3 text-base font-extrabold tabular text-brand-700 ring-1 ring-brand-200 dark:bg-brand-950/30 dark:text-brand-300 dark:ring-brand-800">
                      {money(lineAmt)}
                    </div>
                  </Field>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2 text-xs dark:border-zinc-800">
                  <span className="text-zinc-500">
                    MRP: <b className="tabular text-zinc-700 dark:text-zinc-300">{money(unitMrp)}</b> × {l.qty} = <b className="tabular">{money(l.qty * unitMrp)}</b>
                  </span>
                  <span className="text-zinc-600 dark:text-zinc-300">
                    Rate: <b className="tabular">{money(unitRate)}</b> · Amount: <b className="tabular text-sm text-brand-600 dark:text-brand-400">{money(lineAmt)}</b>
                  </span>
                </div>
              </div>
            )}
          </div>
        );
      })}

      <Button variant="secondary" className="mt-3 w-full" onClick={() => setLines((ls) => [...ls, blankLine()])}>
        <Plus size={16} /> Add Another Product to Bill
      </Button>

      {/* Billing Round-Off / Bargain Final Amount Box */}
      <div className="mt-4 rounded-2xl bg-zinc-50 p-3.5 ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
        <div className="flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-200">
            <input
              type="checkbox"
              checked={useFixedFinalTotal}
              onChange={(e) => {
                const checked = e.target.checked;
                setUseFixedFinalTotal(checked);
                if (checked && !fixedFinalTotal) setFixedFinalTotal(rawSellingSubtotal);
              }}
              className="h-4 w-4 accent-brand-600"
            />
            <IndianRupee size={14} className="text-brand-600" />
            Billing Round-Off / Bargain Final Total
          </label>
          <span className="text-xs text-zinc-500">Items Sum: {money(rawSellingSubtotal)}</span>
        </div>

        {useFixedFinalTotal && (
          <div className="mt-2.5 flex items-center gap-2">
            <Input
              type="number"
              inputMode="decimal"
              value={fixedFinalTotal || ""}
              onChange={(e) => setFixedFinalTotal(Math.max(0, Number(e.target.value)))}
              placeholder="Enter final agreed total (₹)"
              className="text-base font-extrabold"
            />
            {roundOffDiff !== 0 && (
              <Badge tone={roundOffDiff > 0 ? "good" : "brand"}>
                Round-Off: {roundOffDiff > 0 ? `-${money(roundOffDiff)}` : `+${money(Math.abs(roundOffDiff))}`}
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* PRODUCT SUMMARY VIEW: MRP -> Product -> Quantity -> Rate -> Amount */}
      {computedSummaryRows.length > 0 && (
        <div className="mt-4 rounded-2xl border border-brand-200 bg-brand-50/40 p-3.5 dark:border-brand-900/60 dark:bg-brand-950/20">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-brand-700 dark:text-brand-300">
              <ClipboardList size={15} /> Bill Summary (MRP · Product · Qty · Rate · Amount)
            </span>
            <span className="text-[11px] font-medium text-zinc-500">
              {computedSummaryRows.reduce((a, r) => a + r.qty, 0)} pcs total
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
            <table className="w-full min-w-[440px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-left font-bold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-800/80 dark:text-zinc-300">
                  <th className="px-2 py-2 text-right">MRP</th>
                  <th className="px-2.5 py-2">Product</th>
                  <th className="px-2 py-2 text-center">Qty</th>
                  <th className="px-2 py-2 text-right">Rate</th>
                  <th className="px-2.5 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 tabular">
                {computedSummaryRows.map((r) => (
                  <tr key={r.idx}>
                    <td className="px-2 py-2 text-right font-semibold text-zinc-600 dark:text-zinc-400">
                      {money(r.unitMrp)}
                    </td>
                    <td className="px-2.5 py-2">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {r.idx}. {r.product}
                      </div>
                      <div className="text-[10px] text-zinc-500">
                        Size {r.size}{r.sleeve ? ` · ${r.sleeve}` : ""}
                      </div>
                    </td>
                    <td className="px-2 py-2 text-center font-semibold">{r.qty}</td>
                    <td className="px-2 py-2 text-right font-semibold text-zinc-700 dark:text-zinc-300">
                      {money(r.unitRate)}
                    </td>
                    <td className="px-2.5 py-2 text-right font-bold text-zinc-900 dark:text-zinc-100">
                      {money(r.lineAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-zinc-200 bg-zinc-50/80 font-bold dark:border-zinc-700 dark:bg-zinc-800/40 tabular">
                  <td className="px-2 py-2 text-right text-zinc-600 dark:text-zinc-400" title="Total MRP">
                    {money(totalActualMrp)}
                  </td>
                  <td className="px-2.5 py-2" colSpan={2}>
                    Subtotal
                  </td>
                  <td className="px-2 py-2 text-right text-zinc-500">
                    {computedSummaryRows.reduce((a, r) => a + r.qty, 0)} pcs
                  </td>
                  <td className="px-2.5 py-2 text-right text-zinc-900 dark:text-zinc-100">
                    {money(rawSellingSubtotal)}
                  </td>
                </tr>
                {useFixedFinalTotal && roundOffDiff !== 0 && (
                  <tr className="border-t border-zinc-200 bg-amber-50/70 font-bold text-amber-900 dark:border-zinc-700 dark:bg-amber-950/30 dark:text-amber-300 tabular">
                    <td className="px-2.5 py-2" colSpan={4}>
                      Round-Off / Bargain Adjustment
                    </td>
                    <td className="px-2.5 py-2 text-right">
                      {roundOffDiff > 0 ? `-${money(roundOffDiff)}` : `+${money(Math.abs(roundOffDiff))}`}
                    </td>
                  </tr>
                )}
                <tr className="border-t-2 border-zinc-200 bg-zinc-50 font-extrabold dark:border-zinc-700 dark:bg-zinc-800/70 tabular">
                  <td className="px-2.5 py-2.5" colSpan={3}>
                    FINAL BILL TOTAL
                  </td>
                  <td className="px-2 py-2.5 text-right text-[10px] font-semibold uppercase text-zinc-500">
                    MRP: {money(totalActualMrp)}
                  </td>
                  <td className="px-2.5 py-2.5 text-right text-base text-brand-600 dark:text-brand-400">
                    {money(finalBillTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Customer Payment Method */}
      <Field label="Customer Payment Method" className="mt-4">
        <div className="flex flex-wrap gap-1.5">
          {payModes.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setMode(p)}
              className={`h-10 rounded-xl px-3.5 text-sm font-semibold ring-1 transition ${
                mode === p
                  ? "bg-brand-600 text-white ring-brand-600 shadow-xs"
                  : "bg-white ring-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:ring-zinc-700"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </Field>
    </Sheet>
  );
}
