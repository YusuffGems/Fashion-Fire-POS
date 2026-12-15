"use client";
// Party Ledger entry: pick party → purchase details appear automatically → type payment.
import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import { listItems, partySummary } from "@/lib/calc";
import { money, prettyDate, todayISO } from "@/lib/format";
import type { AppData, PartyPayment, WithId } from "@/lib/types";

export function PaymentForm({ data, open, onClose, edit, party }: { data: AppData; open: boolean; onClose: () => void; edit?: WithId<PartyPayment> | null; party?: string }) {
  const { refresh } = useData();
  const toast = useToast();
  const pay = listItems(data, "payment").filter((p) => !/credit/i.test(p));
  const blank = (): PartyPayment => ({ date: todayISO(), party: party ?? "", amount: 0, paymentMode: pay[0] ?? "Cash", remarks: "" });
  const [f, setF] = useState<PartyPayment>(blank());
  const [saving, setSaving] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) setF(edit ? { ...blank(), ...edit } : blank()); }, [open, edit, party]);
  const set = (p: Partial<PartyPayment>) => setF((x) => ({ ...x, ...p }));
  const parties = partySummary(data);
  const info = parties.find((p) => p.party === f.party);
  const outstandingNow = info ? info.outstanding + (edit ? Number(edit.amount) : 0) : 0;
  async function save() {
    setSaving(true);
    try {
      if (edit) await api.update("partyPayments", edit.id, f); else await api.add("partyPayments", f);
      await refresh(); toast(`Payment saved · balance ${money(outstandingNow - f.amount)}`); onClose();
    } catch (e) { toast((e as Error).message, "err"); } finally { setSaving(false); }
  }
  return (
    <Sheet open={open} onClose={onClose} title={edit ? "Edit payment" : "Pay a party (Ledger)"}
      footer={<Button className="w-full" size="lg" disabled={!f.party || !(f.amount > 0) || saving} onClick={save}>{saving ? "Saving…" : "Save payment"}</Button>}>
      <div className="space-y-3">
        <Field label="Party name">
          <Select value={f.party} placeholder={parties.length ? "Choose party" : "Add a purchase first"} options={parties.map((p) => p.party)} onChange={(e) => set({ party: e.target.value })} />
        </Field>
        {info && (
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-zinc-50 p-3 text-sm ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
            <div><div className="text-xs text-zinc-500">Purchase date</div><div className="font-medium">{prettyDate(info.lastDate) || "–"}</div></div>
            <div><div className="text-xs text-zinc-500">Bill No</div><div className="font-medium">{info.lastBillNo || "–"}</div></div>
            <div><div className="text-xs text-zinc-500">Purchase amount{info.bills > 1 ? ` (${info.bills} bills)` : ""}</div><div className="font-medium">{money(info.purchase)}</div></div>
            <div><div className="text-xs text-zinc-500">Outstanding now</div><div className="font-bold text-red-600">{money(outstandingNow)}</div></div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Payment date"><Input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
          <Field label="Mode"><Select value={f.paymentMode} options={pay} onChange={(e) => set({ paymentMode: e.target.value })} /></Field>
        </div>
        <Field label="Amount paid (₹)"><Input type="number" inputMode="decimal" className="text-lg font-semibold" value={f.amount || ""} onChange={(e) => set({ amount: Number(e.target.value) })} /></Field>
        {info && f.amount > 0 && <p className="text-sm">Outstanding after payment: <b className={outstandingNow - f.amount > 0 ? "text-red-600" : "text-emerald-600"}>{money(outstandingNow - f.amount)}</b></p>}
        <Field label="Remarks"><Input value={f.remarks} onChange={(e) => set({ remarks: e.target.value })} /></Field>
      </div>
    </Sheet>
  );
}
