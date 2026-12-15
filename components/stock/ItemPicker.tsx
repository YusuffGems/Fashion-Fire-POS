"use client";
// Category -> Product -> Size -> Sleeve picker with inline "+ New Category / Product / Size" creation
// and optional multi-size selection for fast stock entry.
import { Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { Field, Input, Select } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import { categories, category, listItems } from "@/lib/calc";
import type { AppData } from "@/lib/types";

export interface ItemValue {
  category: string;
  product: string;
  size: string;
  sizes?: string[];
  sleeve: string;
}
export const emptyItem: ItemValue = { category: "", product: "", size: "", sizes: [], sleeve: "" };

export function ItemPicker({
  data,
  value,
  onChange,
  allowQuickCreate = true,
  multiSize = false,
}: {
  data: AppData;
  value: ItemValue;
  onChange: (v: ItemValue) => void;
  allowQuickCreate?: boolean;
  multiSize?: boolean;
}) {
  const { refresh } = useData();
  const toast = useToast();
  const cat = category(data, value.category);
  const set = (p: Partial<ItemValue>) => onChange({ ...value, ...p });

  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatSizes, setNewCatSizes] = useState("S, M, L, XL");
  const [newCatSleeve, setNewCatSleeve] = useState(false);

  const [addingProd, setAddingProd] = useState(false);
  const [newProdName, setNewProdName] = useState("");

  const [addingSize, setAddingSize] = useState(false);
  const [newSizeName, setNewSizeName] = useState("");

  const selectedSizes: string[] = value.sizes && value.sizes.length > 0
    ? value.sizes
    : value.size
    ? [value.size]
    : [];

  const toggleMultiSize = (sz: string) => {
    const exists = selectedSizes.includes(sz);
    const next = exists ? selectedSizes.filter((s) => s !== sz) : [...selectedSizes, sz];
    set({ sizes: next, size: next[0] || "" });
  };

  async function handleCreateCategory() {
    const name = newCatName.trim();
    if (!name) return toast("Enter category name", "err");
    const existing = categories(data).find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      set({ category: existing.name, product: existing.products[0] ?? "", size: "", sizes: [], sleeve: "" });
      setAddingCat(false);
      return;
    }
    const sizes = newCatSizes
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const maxSort = Math.max(0, ...data.categories.map((c) => c.sort || 0));
    try {
      await api.add("categories", {
        name,
        sort: maxSort + 1,
        sizes: sizes.length ? sizes : ["Free Size"],
        products: [name],
        sleeveSplit: newCatSleeve,
      });
      await refresh();
      const firstSz = sizes[0] || "Free Size";
      set({
        category: name,
        product: name,
        size: firstSz,
        sizes: multiSize ? [firstSz] : [],
        sleeve: "",
      });
      setNewCatName("");
      setAddingCat(false);
      toast(`Category "${name}" created`);
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  async function handleCreateProduct() {
    if (!cat) return;
    const prod = newProdName.trim();
    if (!prod) return;
    if (!cat.products.includes(prod)) {
      const { id, ...rest } = cat;
      await api.update("categories", id, { ...rest, products: [...cat.products, prod] });
      await refresh();
    }
    set({ product: prod });
    setNewProdName("");
    setAddingProd(false);
    toast(`Product "${prod}" added`);
  }

  async function handleCreateSize() {
    if (!cat) return;
    const sz = newSizeName.trim();
    if (!sz) return;
    if (!cat.sizes.includes(sz)) {
      const { id, ...rest } = cat;
      await api.update("categories", id, { ...rest, sizes: [...cat.sizes, sz] });
      await refresh();
    }
    if (multiSize) {
      const next = Array.from(new Set([...selectedSizes, sz]));
      set({ sizes: next, size: next[0] || sz });
    } else {
      set({ size: sz });
    }
    setNewSizeName("");
    setAddingSize(false);
    toast(`Size "${sz}" added`);
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {/* Category */}
      <div className="col-span-2">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Category</span>
          {allowQuickCreate && (
            <button
              type="button"
              onClick={() => setAddingCat((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              {addingCat ? <><X size={12} /> Cancel</> : <><Plus size={12} /> New Category</>}
            </button>
          )}
        </div>
        {addingCat ? (
          <div className="space-y-2 rounded-2xl bg-brand-50/70 p-3 ring-1 ring-brand-200 dark:bg-brand-950/30 dark:ring-brand-800">
            <Input
              placeholder="New category name (e.g. Hoodies, Caps)"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
            />
            <Input
              placeholder="Sizes comma-separated (e.g. S, M, L, XL)"
              value={newCatSizes}
              onChange={(e) => setNewCatSizes(e.target.value)}
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={newCatSleeve}
                  onChange={(e) => setNewCatSleeve(e.target.checked)}
                  className="h-4 w-4 accent-brand-600"
                />
                Half / Full sleeve split
              </label>
              <button
                type="button"
                onClick={handleCreateCategory}
                className="inline-flex h-9 items-center gap-1 rounded-xl bg-brand-600 px-3 text-xs font-semibold text-white"
              >
                <Check size={14} /> Add Category
              </button>
            </div>
          </div>
        ) : (
          <Select
            value={value.category}
            placeholder="Choose category"
            options={categories(data).map((c) => c.name)}
            onChange={(e) =>
              set({
                category: e.target.value,
                product: category(data, e.target.value)?.products[0] ?? "",
                size: "",
                sizes: [],
                sleeve: "",
              })
            }
          />
        )}
      </div>

      {/* Product / Brand */}
      <div className="col-span-2">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Product / Brand</span>
          {allowQuickCreate && cat && (
            <button
              type="button"
              onClick={() => setAddingProd((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              {addingProd ? <><X size={12} /> Cancel</> : <><Plus size={12} /> Add Product</>}
            </button>
          )}
        </div>
        {addingProd ? (
          <div className="flex gap-2">
            <Input
              placeholder="New product / brand name"
              value={newProdName}
              onChange={(e) => setNewProdName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateProduct()}
            />
            <button
              type="button"
              onClick={handleCreateProduct}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"
              aria-label="Save product"
            >
              <Check size={18} />
            </button>
          </div>
        ) : (
          <Select
            value={value.product}
            placeholder="Choose product"
            options={cat?.products ?? []}
            disabled={!cat}
            onChange={(e) => set({ product: e.target.value })}
          />
        )}
      </div>

      {/* Size (Single or Multiple Selection) */}
      <div className={cat?.sleeveSplit ? "" : "col-span-2"}>
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            {multiSize ? "Sizes (Select One or Multiple)" : "Size"}
          </span>
          <div className="flex items-center gap-2">
            {multiSize && cat && cat.sizes.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const allSelected = selectedSizes.length === cat.sizes.length;
                  const next = allSelected ? [] : [...cat.sizes];
                  set({ sizes: next, size: next[0] || "" });
                }}
                className="text-[11px] font-semibold text-zinc-500 hover:text-brand-600"
              >
                {selectedSizes.length === cat.sizes.length ? "Clear" : "Select All"}
              </button>
            )}
            {allowQuickCreate && cat && (
              <button
                type="button"
                onClick={() => setAddingSize((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
              >
                {addingSize ? <><X size={12} /> Cancel</> : <><Plus size={12} /> Size</>}
              </button>
            )}
          </div>
        </div>
        {addingSize ? (
          <div className="flex gap-2">
            <Input
              placeholder="e.g. XXL or 44"
              value={newSizeName}
              onChange={(e) => setNewSizeName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreateSize()}
            />
            <button
              type="button"
              onClick={handleCreateSize}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-600 text-white"
              aria-label="Save size"
            >
              <Check size={18} />
            </button>
          </div>
        ) : cat && cat.sizes.length <= 12 ? (
          <div className="flex flex-wrap gap-1.5">
            {cat.sizes.map((s) => {
              const active = multiSize ? selectedSizes.includes(s) : value.size === s;
              return (
                <button
                  type="button"
                  key={s}
                  onClick={() => {
                    if (multiSize) toggleMultiSize(s);
                    else set({ size: s });
                  }}
                  className={`h-10 min-w-[44px] rounded-xl px-2.5 text-sm font-semibold ring-1 transition ${
                    active
                      ? "bg-brand-600 text-white ring-brand-600 shadow-xs"
                      : "ring-zinc-200 hover:bg-zinc-50 dark:ring-zinc-700 dark:hover:bg-zinc-800"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        ) : (
          <Select
            value={value.size}
            placeholder="Size"
            options={cat?.sizes ?? []}
            disabled={!cat}
            onChange={(e) => set({ size: e.target.value, sizes: multiSize ? [e.target.value] : [] })}
          />
        )}
        {multiSize && selectedSizes.length > 0 && (
          <div className="mt-1.5 text-[11px] font-medium text-brand-700 dark:text-brand-300">
            Selected ({selectedSizes.length}): {selectedSizes.join(", ")}
          </div>
        )}
      </div>

      {/* Sleeve */}
      {cat?.sleeveSplit && (
        <Field label="Sleeve">
          <Select
            value={value.sleeve}
            placeholder="Any / not set"
            options={listItems(data, "sleeve").filter((s) => !/not applicable/i.test(s))}
            onChange={(e) => set({ sleeve: e.target.value })}
          />
        </Field>
      )}
    </div>
  );
}
