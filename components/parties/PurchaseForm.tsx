"use client";
// Party Master entry: one row per purchase bill.
import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import { partyNames, partySummary } from "@/lib/calc";
import { todayISO } from "@/lib/format";
import type { AppData, PartyBill, WithId } from "@/lib/types";

const blank = (): PartyBill => ({ date: todayISO(), party: "", billNo: "", amount: 0, phone: "", market: "", remarks: "" });

export function PurchaseForm({ data, open, onClose, edit }: { data: AppData; open: boolean; onClose: () => void; edit?: WithId<PartyBill> | null }) {
  const { refresh } = useData();
  const toast = useToast();
  const [f, setF] = useState<PartyBill>(blank());
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) setF(edit ? { ...blank(), ...edit } : blank()); }, [open, edit]);
  const set = (p: Partial<PartyBill>) => setF((x) => ({ ...x, ...p }));
  const names = partyNames(data);
  const pickParty = (name: string) => {
    const known = partySummary(data).find((p) => p.party === name);
    set({ party: name, phone: f.phone || known?.phone || "", market: f.market || known?.market || "" });
  };
  async function save() {
    setSaving(true);
    try {
      if (edit) await api.update("partyBills", edit.id, f); else await api.add("partyBills", f);
      await refresh(); toast("Purchase saved"); onClose();
    } catch (e) { toast((e as Error).message, "err"); } finally { setSaving(false); }
  }
  return (
    <Sheet open={open} onClose={onClose} title={edit ? "Edit purchase bill" : "New purchase (Party Master)"}
      footer={<Button className="w-full" size="lg" disabled={!f.party.trim() || !(f.amount > 0) || saving} onClick={save}>{saving ? "Saving…" : "Save purchase"}</Button>}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Purchase date"><Input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        <Field label="Bill No"><Input value={f.billNo} onChange={(e) => set({ billNo: e.target.value })} placeholder="B-101 / Opening Due" /></Field>
        <Field label="Party name" className="col-span-2" hint={names.length ? "Pick an existing party or type a new name" : undefined}>
          <Input list="party-names" value={f.party} onChange={(e) => pickParty(e.target.value)} placeholder="e.g. Sri Murugan Textiles" />
          <datalist id="party-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
        </Field>
        <Field label="Purchase amount (₹)" className="col-span-2"><Input type="number" inputMode="decimal" className="text-lg font-semibold" value={f.amount || ""} onChange={(e) => set({ amount: Number(e.target.value) })} /></Field>
        <Field label="Phone"><Input type="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
        <Field label="Market / Place"><Input value={f.market} onChange={(e) => set({ market: e.target.value })} /></Field>
        <Field label="Remarks" className="col-span-2"><Input value={f.remarks} onChange={(e) => set({ remarks: e.target.value })} /></Field>
      </div>
      <p className="mt-3 text-xs text-zinc-500">Old pending amount on takeover day → enter it here with Bill No “Opening Due”. Also add the purchased pieces in Stock.</p>
    </Sheet>
  );
}
