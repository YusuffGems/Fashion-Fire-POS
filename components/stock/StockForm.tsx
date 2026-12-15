"use client";
import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { ItemPicker } from "@/components/stock/ItemPicker";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import { isSleeveSplit, mrpOptionsFor } from "@/lib/calc";
import { money, todayISO } from "@/lib/format";
import type { AppData, StockItem, WithId } from "@/lib/types";

const blank = (): StockItem => ({
  date: todayISO(),
  category: "",
  product: "",
  size: "",
  sleeve: "",
  colour: "",
  qty: 1,
  purchasePrice: 0,
  salePrice: 0,
  remarks: "",
});

export function StockForm({
  data,
  open,
  onClose,
  edit,
}: {
  data: AppData;
  open: boolean;
  onClose: () => void;
  edit?: WithId<StockItem> | null;
}) {
  const { refresh } = useData();
  const toast = useToast();
  const [f, setF] = useState<StockItem>(blank());
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const isExistingEdit = Boolean(edit && edit.id > 0);

  useEffect(() => {
    if (open) {
      if (edit) {
        setF({
          ...blank(),
          ...edit,
          date: edit.date || todayISO(),
        });
        setSelectedSizes(edit.size ? [String(edit.size)] : []);
      } else {
        setF({ ...blank(), date: todayISO() });
        setSelectedSizes([]);
      }
    }
  }, [open, edit]);

  const set = (p: Partial<StockItem>) => setF((x) => ({ ...x, ...p }));

  const activeSizes = isExistingEdit
    ? f.size
      ? [String(f.size)]
      : []
    : selectedSizes.length > 0
    ? selectedSizes
    : f.size
    ? [String(f.size)]
    : [];

  const existingMrps =
    f.category && f.product ? mrpOptionsFor(data, f.category, f.product, activeSizes[0], f.sleeve) : [];

  const perSizeQty = Math.max(0, Number(f.qty) || 0);
  const totalPcs = perSizeQty * activeSizes.length;
  const valid = Boolean(f.category && f.product && activeSizes.length > 0 && perSizeQty > 0);
  const unitMargin = (Number(f.salePrice) || 0) - (Number(f.purchasePrice) || 0);

  async function save(addAnother: boolean) {
    if (!valid) return toast("Choose category, product, at least one size, and quantity", "err");
    setSaving(true);
    try {
      const selectedDate = f.date || todayISO();
      const sleeveVal = isSleeveSplit(data, f.category) ? f.sleeve : "";

      if (isExistingEdit && edit) {
        const row: StockItem = {
          ...f,
          date: selectedDate,
          size: activeSizes[0],
          sleeve: sleeveVal,
        };
        await api.update("stock", edit.id, row);
        await refresh();
        toast("Stock updated");
      } else {
        const rows: StockItem[] = activeSizes.map((sz) => ({
          ...f,
          date: selectedDate,
          size: String(sz),
          sleeve: sleeveVal,
          qty: perSizeQty,
        }));
        await api.add("stock", rows.length === 1 ? rows[0] : rows);
        await refresh();
        toast(
          rows.length > 1
            ? `Saved ${totalPcs} pcs across ${rows.length} sizes (${activeSizes.join(", ")})`
            : `Saved ${perSizeQty} pcs (${f.product} - ${activeSizes[0]})`
        );
      }

      if (addAnother && !isExistingEdit) {
        set({ date: selectedDate, size: "", qty: 1 });
        setSelectedSizes([]);
      } else {
        onClose();
      }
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
      title={isExistingEdit ? "Edit Stock Entry" : edit ? "Restock Product" : "Add Stock / Purchase"}
      footer={
        <div className="flex gap-2">
          {!isExistingEdit && (
            <Button variant="secondary" className="flex-1" disabled={!valid || saving} onClick={() => save(true)}>
              Save & Next
            </Button>
          )}
          <Button className="flex-1" disabled={!valid || saving} onClick={() => save(false)}>
            {saving
              ? "Saving…"
              : activeSizes.length > 1
              ? `Save ${activeSizes.length} Sizes (${totalPcs} pcs)`
              : "Save Stock"}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <Field label="Purchase / Entry Date (Select Today or Any Past Date)">
          <Input type="date" value={f.date || todayISO()} onChange={(e) => set({ date: e.target.value })} />
        </Field>

        <ItemPicker
          data={data}
          value={{ ...f, sizes: selectedSizes }}
          multiSize={!isExistingEdit}
          onChange={(v) => {
            const nextSizes = v.sizes ?? (v.size ? [v.size] : []);
            setSelectedSizes(nextSizes);
            set({
              category: v.category,
              product: v.product,
              size: nextSizes[0] || v.size || "",
              sleeve: v.sleeve,
            });
          }}
          allowQuickCreate
        />

        <div className="grid grid-cols-2 gap-3">
          <Field label={activeSizes.length > 1 ? "Qty per Size (pcs)" : "Quantity (pcs)"}>
            <Input
              type="number"
              inputMode="numeric"
              value={f.qty || ""}
              onChange={(e) => set({ qty: Number(e.target.value) })}
            />
          </Field>
          <Field label="Colour / Batch Label">
            <Input value={f.colour} onChange={(e) => set({ colour: e.target.value })} placeholder="e.g. Premium Wash" />
          </Field>
          <Field label="Purchase Price / pc (₹)">
            <Input
              type="number"
              inputMode="decimal"
              value={f.purchasePrice || ""}
              placeholder="0"
              onChange={(e) => set({ purchasePrice: Number(e.target.value) })}
            />
          </Field>
          <Field label="Selling MRP / pc (₹)">
            <Input
              type="number"
              inputMode="decimal"
              value={f.salePrice || ""}
              placeholder="e.g. 799 or 999"
              onChange={(e) => set({ salePrice: Number(e.target.value) })}
            />
          </Field>
        </div>

        {existingMrps.length > 0 && (
          <div className="rounded-xl bg-zinc-50 p-2.5 ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
            <div className="mb-1.5 text-[11px] font-semibold text-zinc-500">
              Existing MRPs for {f.product} (tap to reuse or type a new MRP above):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {existingMrps.map((mrp) => (
                <button
                  key={mrp}
                  type="button"
                  onClick={() => set({ salePrice: mrp })}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ring-1 ${
                    Number(f.salePrice) === mrp
                      ? "bg-brand-600 text-white ring-brand-600"
                      : "bg-white text-zinc-700 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-700"
                  }`}
                >
                  {money(mrp)}
                </button>
              ))}
            </div>
          </div>
        )}

        <Field label="Remarks (optional)">
          <Input value={f.remarks} onChange={(e) => set({ remarks: e.target.value })} placeholder="Supplier / batch note" />
        </Field>

        {totalPcs > 0 && (f.purchasePrice > 0 || f.salePrice > 0) && (
          <div className="rounded-2xl bg-zinc-50 p-3 text-xs ring-1 ring-zinc-200 dark:bg-zinc-950 dark:ring-zinc-800">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">
                Total Purchase Cost ({totalPcs} pcs{activeSizes.length > 1 ? ` · ${activeSizes.length} sizes` : ""}):
              </span>
              <b className="tabular text-sm">{money(totalPcs * (Number(f.purchasePrice) || 0))}</b>
            </div>
            {f.salePrice > 0 && (
              <div className="mt-1 flex items-center justify-between">
                <span className="flex items-center gap-1 text-zinc-500">
                  <Sparkles size={12} className="text-emerald-500" /> Expected Profit / pc:
                </span>
                <b className={`tabular text-sm ${unitMargin >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600"}`}>
                  {money(unitMargin)} ({money(unitMargin * totalPcs)} total)
                </b>
              </div>
            )}
          </div>
        )}
      </div>
    </Sheet>
  );
}
