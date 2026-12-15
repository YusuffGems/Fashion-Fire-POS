"use client";
import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import { listItems } from "@/lib/calc";
import { todayISO } from "@/lib/format";
import type { AppData, Expense, WithId } from "@/lib/types";

export function ExpenseForm({ data, open, onClose, edit }: { data: AppData; open: boolean; onClose: () => void; edit?: WithId<Expense> | null }) {
  const { refresh } = useData();
  const toast = useToast();
  const heads = listItems(data, "expense");
  const pay = listItems(data, "payment");
  const blank = (): Expense => ({ date: todayISO(), head: heads[0] ?? "", description: "", amount: 0, paymentMode: pay[0] ?? "Cash", remarks: "" });
  const [f, setF] = useState<Expense>(blank());
  const [saving, setSaving] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) setF(edit ? { ...blank(), ...edit } : blank()); }, [open, edit]);
  const set = (p: Partial<Expense>) => setF((x) => ({ ...x, ...p }));
  async function save() {
    setSaving(true);
    try {
      if (edit) await api.update("expenses", edit.id, f); else await api.add("expenses", f);
      await refresh(); toast("Expense saved"); onClose();
    } catch (e) { toast((e as Error).message, "err"); } finally { setSaving(false); }
  }
  return (
    <Sheet open={open} onClose={onClose} title={edit ? "Edit expense" : "Add expense"}
      footer={<Button className="w-full" size="lg" disabled={!f.head || !(f.amount > 0) || saving} onClick={save}>{saving ? "Saving…" : "Save expense"}</Button>}>
      <div className="space-y-3">
        <Field label="Date"><Input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        <Field label="Expense head">
          <div className="flex flex-wrap gap-1.5">
            {heads.map((h) => (
              <button key={h} type="button" onClick={() => set({ head: h })} className={`h-9 rounded-xl px-3 text-sm ring-1 ${f.head === h ? "bg-brand-600 text-white ring-brand-600" : "ring-zinc-200 dark:ring-zinc-700"}`}>{h}</button>
            ))}
          </div>
        </Field>
        <Field label="Amount (₹)"><Input type="number" inputMode="decimal" value={f.amount || ""} onChange={(e) => set({ amount: Number(e.target.value) })} className="text-lg font-semibold" /></Field>
        <Field label="Description (optional)"><Input value={f.description} onChange={(e) => set({ description: e.target.value })} /></Field>
        <Field label="Paid by"><Select value={f.paymentMode} options={pay.filter((p) => !/credit/i.test(p))} onChange={(e) => set({ paymentMode: e.target.value })} /></Field>
      </div>
    </Sheet>
  );
}
