"use client";
import { Plus, X } from "lucide-react";
import { useState } from "react";

/** Small list editor: chips with × and an input to add new values. */
export function ChipEditor({ items, onChange, placeholder }: { items: string[]; onChange: (items: string[]) => void; placeholder: string }) {
  const [v, setV] = useState("");
  const add = () => {
    const parts = v.split(",").map((s) => s.trim()).filter(Boolean).filter((s) => !items.includes(s));
    if (parts.length) onChange([...items, ...parts]);
    setV("");
  };
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((it) => (
          <span key={it} className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 py-1 pl-2.5 pr-1 text-sm dark:bg-zinc-800">
            {it}
            <button onClick={() => { if (confirm(`Remove “${it}”? Old entries keep their value.`)) onChange(items.filter((x) => x !== it)); }} className="rounded p-0.5 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700" aria-label={`Remove ${it}`}><X size={14} /></button>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder={placeholder}
          className="h-10 flex-1 rounded-xl bg-white px-3 text-sm ring-1 ring-zinc-200 outline-none focus:ring-2 focus:ring-brand-500 dark:bg-zinc-900 dark:ring-zinc-700" />
        <button onClick={add} className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white" aria-label="Add"><Plus size={18} /></button>
      </div>
    </div>
  );
}
