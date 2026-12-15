"use client";
import { MessageCircle, Phone, Plus, Search, Trash2, UserPlus, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { DataGate } from "@/components/ui/DataGate";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, Empty, Stat } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { useToast } from "@/components/ui/Toast";
import { api, useData } from "@/lib/api";
import { customerDirectory } from "@/lib/calc";
import { money, num, prettyDate, todayISO } from "@/lib/format";
import type { AppData } from "@/lib/types";

function CustomersView({ data }: { data: AppData }) {
  const { refresh } = useData();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const list = useMemo(() => {
    const all = customerDirectory(data);
    if (!q.trim()) return all;
    const t = q.toLowerCase();
    return all.filter((c) => c.name.toLowerCase().includes(t) || c.phone.toLowerCase().includes(t) || c.notes.toLowerCase().includes(t));
  }, [data, q]);

  const totalSpent = list.reduce((a, c) => a + c.totalSpent, 0);
  const repeatCustomers = list.filter((c) => c.billsCount > 1).length;

  async function addCustomer() {
    if (!phone.trim() && !name.trim()) return toast("Enter client name or mobile number", "err");
    setSaving(true);
    try {
      await api.add("customers", {
        name: name.trim() || "Customer",
        phone: phone.trim(),
        notes: notes.trim(),
        createdAt: todayISO(),
      });
      await refresh();
      toast("Customer saved");
      setName("");
      setPhone("");
      setNotes("");
      setOpen(false);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setSaving(false);
    }
  }

  async function delCustomer(id?: number) {
    if (!id) return toast("This customer comes from a bill record", "err");
    if (!confirm("Delete this customer from directory?")) return;
    try {
      await api.remove("customers", id);
      await refresh();
      toast("Removed");
    } catch (e) {
      toast((e as Error).message, "err");
    }
  }

  const exportTables = () => [
    {
      title: "Customer Mobile Directory",
      subtitle: `Total saved clients: ${list.length}`,
      head: ["Client Name", "Mobile Number", "Total Bills", "Pieces Bought", "Total Purchase", "Last Visit", "Notes"],
      numeric: [2, 3, 4],
      rows: list.map((c) => [c.name, c.phone, c.billsCount, c.totalPcs, money(c.totalSpent), prettyDate(c.lastVisit), c.notes]),
    },
  ];

  return (
    <>
      <PageHeader
        title="Customers & Mobiles"
        subtitle="Saved client mobile numbers, WhatsApp quick-chat & purchase history"
        actions={
          <>
            <ExportButtons build={exportTables} fileName="fashion-fire-customers" />
            <Button size="sm" onClick={() => setOpen(true)}>
              <UserPlus size={16} /> Add Client
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-3 gap-3">
        <Stat label="Saved Clients" value={num(list.length)} tone="brand" />
        <Stat label="Repeat Clients" value={num(repeatCustomers)} tone="good" />
        <Stat label="Client Revenue" value={money(totalSpent)} />
      </div>

      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <Input
          className="pl-9"
          placeholder="Search client name or mobile number…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {list.length === 0 ? (
        <Empty title="No customers saved yet">
          Customer mobile numbers entered during billing are saved here automatically, or click Add Client.
        </Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c, idx) => {
            const digits = c.phone.replace(/[^0-9]/g, "");
            const waNum = digits.length === 10 ? `91${digits}` : digits;
            return (
              <Card key={`${c.phone}-${c.name}-${idx}`} pad={false}>
                <div className="flex flex-col justify-between p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 font-bold text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">
                        <Users size={18} />
                      </div>
                      <div>
                        <div className="font-bold">{c.name}</div>
                        <div className="text-xs font-medium text-zinc-500">
                          {c.phone || "No mobile number"}
                        </div>
                      </div>
                    </div>
                    {c.id && (
                      <button
                        onClick={() => delCustomer(c.id)}
                        className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
                        aria-label="Delete customer"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-3 rounded-xl bg-zinc-50 p-2.5 text-center text-xs dark:bg-zinc-950">
                    <div>
                      <div className="text-zinc-500">Bills</div>
                      <div className="font-bold tabular">{num(c.billsCount)}</div>
                    </div>
                    <div>
                      <div className="text-zinc-500">Pieces</div>
                      <div className="font-bold tabular">{num(c.totalPcs)}</div>
                    </div>
                    <div>
                      <div className="text-zinc-500">Spent</div>
                      <div className="font-bold text-brand-600 tabular dark:text-brand-400">{money(c.totalSpent)}</div>
                    </div>
                  </div>

                  {c.notes && <p className="mt-2 text-xs text-zinc-500">{c.notes}</p>}

                  <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
                    <span className="text-[11px] text-zinc-400">
                      {c.lastVisit ? `Last: ${prettyDate(c.lastVisit)}` : "Saved contact"}
                    </span>
                    {waNum && (
                      <div className="flex gap-1.5">
                        <a
                          href={`tel:${c.phone}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-zinc-100 px-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200"
                        >
                          <Phone size={12} /> Call
                        </a>
                        <a
                          href={`https://wa.me/${waNum}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <MessageCircle size={12} /> WhatsApp
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Add New Client"
        footer={
          <Button className="w-full" size="lg" onClick={addCustomer} disabled={saving}>
            <Plus size={16} /> {saving ? "Saving…" : "Save Client Mobile"}
          </Button>
        }
      >
        <div className="space-y-3">
          <Field label="Client Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Karthik" />
          </Field>
          <Field label="Mobile Number">
            <Input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. 9876543210" />
          </Field>
          <Field label="Notes (Size preference, VIP, etc.)">
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Shirt Size L, Regular buyer" />
          </Field>
        </div>
      </Sheet>
    </>
  );
}

export default function Page() {
  return <DataGate>{(d) => <CustomersView data={d} />}</DataGate>;
}
