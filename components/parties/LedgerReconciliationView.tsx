"use client";
import { ArrowLeft, FileDown, MessageCircle, Printer, Share2, UserCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { partyNames, partySummary } from "@/lib/calc";
import { getShopProfile, prettyDate, todayISO } from "@/lib/format";
import type { AppData } from "@/lib/types";

interface LedgerEntry {
  id: string;
  date: string;
  description: string;
  debit: number;
  credit: number;
  drOrCr: "Dr" | "Cr";
  closingBalance: number;
}

const fmtAmount = (n: number) =>
  "₹" +
  Math.abs(Number(n) || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtPdfAmount = (n: number) =>
  "Rs " +
  Math.abs(Number(n) || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function LedgerReconciliationView({
  data,
  initialParty,
  onBackToDues,
}: {
  data: AppData;
  initialParty?: string;
  onBackToDues?: () => void;
}) {
  const shop = getShopProfile(data);
  const parties = useMemo(() => partyNames(data), [data]);
  const summaries = useMemo(() => partySummary(data), [data]);

  const [selectedParty, setSelectedParty] = useState<string>(initialParty || parties[0] || "taj");
  const [customerLabel, setCustomerLabel] = useState<string>(initialParty || parties[0] || "taj");
  const [phoneNo, setPhoneNo] = useState<string>("8939736143");
  const [gstNo, setGstNo] = useState<string>("—");
  const [createdBy, setCreatedBy] = useState<string>("Taj");
  const [address, setAddress] = useState<string>(
    "65/1, Grand Southern Trunk Rd, Ramapuram, Guindy Industrial Estate, SIDCO Industrial Estate, Guindy, Chennai, Tamil Nadu 600032"
  );
  const [periodLabel, setPeriodLabel] = useState<string>("Beginning to Today");
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [showEditMeta, setShowEditMeta] = useState<boolean>(false);

  useEffect(() => {
    if (initialParty) {
      setSelectedParty(initialParty);
      setCustomerLabel(initialParty);
      const sum = summaries.find((s) => s.party === initialParty);
      if (sum?.phone) setPhoneNo(sum.phone);
      if (sum?.market) setAddress(sum.market);
    }
  }, [initialParty, summaries]);

  const handleSelectParty = (name: string) => {
    setSelectedParty(name);
    setCustomerLabel(name || "Walk-in Party");
    const sum = summaries.find((s) => s.party === name);
    if (sum?.phone) setPhoneNo(sum.phone);
    if (sum?.market) setAddress(sum.market);
  };

  const ledger = useMemo(() => {
    const partyBills = data.partyBills.filter((b) => !selectedParty || b.party === selectedParty);
    const partyPays = data.partyPayments.filter((p) => !selectedParty || p.party === selectedParty);

    const rawEvents: {
      sortKey: string;
      date: string;
      description: string;
      debit: number;
      credit: number;
    }[] = [];

    for (const b of partyBills) {
      rawEvents.push({
        sortKey: `${b.date || ""}-1-${b.id}`,
        date: b.date || "",
        description: b.billNo ? `Bill ${b.billNo}` : "Bill Cash",
        debit: Number(b.amount) || 0,
        credit: 0,
      });
    }

    for (const p of partyPays) {
      rawEvents.push({
        sortKey: `${p.date || ""}-2-${p.id}`,
        date: p.date || "",
        description: p.paymentMode ? `Payment ${p.paymentMode}` : "Payment Cash",
        debit: 0,
        credit: Number(p.amount) || 0,
      });
    }

    rawEvents.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

    let running = Number(openingBalance) || 0;
    const rows: LedgerEntry[] = [];
    let totalDebit = 0;
    let totalCredit = 0;

    for (let idx = 0; idx < rawEvents.length; idx++) {
      const ev = rawEvents[idx];
      running = running + ev.debit - ev.credit;
      totalDebit += ev.debit;
      totalCredit += ev.credit;
      rows.push({
        id: `${ev.sortKey}-${idx}`,
        date: ev.date,
        description: ev.description,
        debit: ev.debit,
        credit: ev.credit,
        drOrCr: running >= 0 ? "Dr" : "Cr",
        closingBalance: running,
      });
    }

    return {
      rows,
      totalDebit,
      totalCredit,
      closingBalance: running,
      drOrCr: running >= 0 ? ("Dr" as const) : ("Cr" as const),
    };
  }, [data.partyBills, data.partyPayments, selectedParty, openingBalance]);

  const generatedStamp = `${prettyDate(todayISO())}, ${new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  })}`;

  const shareText = useMemo(() => {
    const lines = [
      `*LEDGER RECONCILIATION*`,
      `To: *${shop.shopName || "Fashion Fire"}*`,
      `Customer / Party: *${customerLabel || selectedParty}*`,
      `Phone No.: ${phoneNo || "—"} | GST No.: ${gstNo || "—"}`,
      `Time Period: ${periodLabel} | Created By: ${createdBy || "—"}`,
      `────────────────────`,
      `Opening Balance: *${fmtAmount(openingBalance)}* (${openingBalance >= 0 ? "Dr" : "Cr"})`,
    ];
    for (const r of ledger.rows) {
      lines.push(
        `• ${r.date} | ${r.description} | Dr: ${r.debit ? fmtAmount(r.debit) : "—"} | Cr: ${
          r.credit ? fmtAmount(r.credit) : "—"
        } | Bal: *${fmtAmount(r.closingBalance)}* ${r.drOrCr}`
      );
    }
    lines.push(
      `────────────────────`,
      `Total Debit: *${fmtAmount(ledger.totalDebit)}*`,
      `Total Credit: *${fmtAmount(ledger.totalCredit)}*`,
      `Closing Outstanding: *${fmtAmount(ledger.closingBalance)} ${ledger.drOrCr}*`
    );
    return lines.join("\n");
  }, [
    shop.shopName,
    customerLabel,
    selectedParty,
    phoneNo,
    gstNo,
    periodLabel,
    createdBy,
    openingBalance,
    ledger,
  ]);

  const shareWhatsApp = () => {
    const cleanPhone = (phoneNo || "").replace(/[^0-9]/g, "");
    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(shareText)}`
      : `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const downloadPdf = async () => {
    const { jsPDF } = await import("jspdf");
    const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
    const W = doc.internal.pageSize.getWidth();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Ledger Reconciliation", W / 2, 42, { align: "center" });

    doc.setFontSize(9.5);
    doc.text(`To: ${shop.shopName || "Fashion Fire"}`, 36, 72);
    doc.text(`Customer: ${customerLabel || selectedParty}`, W / 2 + 10, 72);
    doc.line(36, 80, W - 36, 80);

    doc.setFont("helvetica", "normal");
    doc.text(`Phone No.: ${phoneNo || "—"}`, 36, 96);
    doc.text(`GST No.: ${gstNo || "—"}`, W / 2 + 10, 96);
    doc.line(36, 104, W - 36, 104);

    doc.text(`Time Period: ${periodLabel}`, 36, 120);
    doc.text(`Created By: ${createdBy || "—"}`, W / 2 + 10, 120);
    doc.line(36, 128, W - 36, 128);

    doc.text(`Address: ${address || "—"}`, 36, 144, { maxWidth: W - 72 });
    doc.line(36, 162, W - 36, 162);

    const bodyRows: string[][] = [
      [
        "Opening Balance",
        "",
        fmtPdfAmount(openingBalance),
        "—",
        openingBalance >= 0 ? "Dr" : "Cr",
        fmtPdfAmount(openingBalance),
      ],
      ...ledger.rows.map((r) => [
        r.date,
        r.description,
        r.debit ? fmtPdfAmount(r.debit) : "—",
        r.credit ? fmtPdfAmount(r.credit) : "—",
        r.drOrCr,
        fmtPdfAmount(r.closingBalance),
      ]),
    ];

    autoTable(doc, {
      startY: 174,
      head: [["Date", "Description", "Debit", "Credit", "Dr or Cr", "Closing Balance"]],
      body: bodyRows,
      foot: [
        [
          "Closing Balance / Total",
          "",
          fmtPdfAmount(ledger.totalDebit),
          fmtPdfAmount(ledger.totalCredit),
          ledger.drOrCr,
          fmtPdfAmount(ledger.closingBalance),
        ],
      ],
      theme: "grid",
      styles: { fontSize: 8.5, cellPadding: 5, textColor: [24, 24, 27] },
      headStyles: { fillColor: [248, 250, 252], textColor: [15, 23, 42], fontStyle: "bold" },
      footStyles: { fillColor: [248, 250, 252], textColor: [15, 23, 42], fontStyle: "bold" },
      columnStyles: {
        2: { halign: "right" },
        3: { halign: "right" },
        5: { halign: "right" },
      },
      margin: { left: 36, right: 36 },
    });

    const afterTableY =
      ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || 320) + 16;

    autoTable(doc, {
      startY: afterTableY,
      body: [
        ["Total Debit", fmtPdfAmount(ledger.totalDebit)],
        ["Total Credit", fmtPdfAmount(ledger.totalCredit)],
        ["Closing Outstanding", `${fmtPdfAmount(ledger.closingBalance)} ${ledger.drOrCr}`],
      ],
      theme: "grid",
      styles: { fontSize: 8.5, cellPadding: 5, textColor: [24, 24, 27] },
      columnStyles: { 1: { halign: "right", fontStyle: "bold" } },
      margin: { left: W / 2 + 10, right: 36 },
    });

    doc.save(`Ledger-Reconciliation-${(customerLabel || selectedParty || "Party").replace(/\s+/g, "-")}.pdf`);
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            {onBackToDues && (
              <Button type="button" size="sm" variant="secondary" onClick={onBackToDues}>
                <ArrowLeft size={15} /> Back to Dues
              </Button>
            )}
            {parties.length > 0 && (
              <Field label="Party" className="min-w-[160px]">
                <Select
                  value={selectedParty}
                  options={parties}
                  onChange={(e) => handleSelectParty(e.target.value)}
                />
              </Field>
            )}
            <Field label="Opening Balance (₹)" className="w-36">
              <Input
                type="number"
                inputMode="decimal"
                value={openingBalance || ""}
                onChange={(e) => setOpeningBalance(Number(e.target.value) || 0)}
              />
            </Field>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setShowEditMeta((v) => !v)}
            >
              <UserCheck size={15} /> {showEditMeta ? "Hide Info" : "Edit Info"}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={shareWhatsApp}>
              <MessageCircle size={15} /> Share WhatsApp
            </Button>
            <Button size="sm" variant="primary" onClick={downloadPdf}>
              <FileDown size={15} /> Export PDF
            </Button>
            <Button size="sm" variant="secondary" onClick={() => window.print()}>
              <Printer size={15} /> Print
            </Button>
          </div>
        </div>

        {showEditMeta && (
          <div className="mt-4 grid gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Customer / Party Name">
              <Input value={customerLabel} onChange={(e) => setCustomerLabel(e.target.value)} />
            </Field>
            <Field label="Phone No.">
              <Input value={phoneNo} onChange={(e) => setPhoneNo(e.target.value)} />
            </Field>
            <Field label="GST No.">
              <Input value={gstNo} onChange={(e) => setGstNo(e.target.value)} />
            </Field>
            <Field label="Time Period">
              <Input value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} />
            </Field>
            <Field label="Created By">
              <Input value={createdBy} onChange={(e) => setCreatedBy(e.target.value)} />
            </Field>
            <Field label="Address">
              <Input value={address} onChange={(e) => setAddress(e.target.value)} />
            </Field>
          </div>
        )}
      </Card>

      {/* Exact Ledger Reconciliation Statement */}
      <div className="rounded-2xl bg-white p-5 text-zinc-900 ring-1 ring-zinc-200 shadow-sm sm:p-7">
        <h2 className="text-center text-xl font-bold tracking-tight text-zinc-950">
          Ledger Reconciliation
        </h2>

        <div className="mt-5 grid grid-cols-1 border-t border-zinc-200 text-xs sm:grid-cols-2 sm:text-sm">
          <div className="border-b border-zinc-200 py-2.5 sm:border-r sm:pr-4">
            <span className="font-bold">To:</span> {shop.shopName || "Fashion Fire"}
          </div>
          <div className="border-b border-zinc-200 py-2.5 sm:pl-4">
            <span className="font-bold">Customer:</span> {customerLabel || selectedParty || "—"}
          </div>

          <div className="border-b border-zinc-200 py-2.5 sm:border-r sm:pr-4">
            <span className="font-bold">Phone No.:</span> {phoneNo || "—"}
          </div>
          <div className="border-b border-zinc-200 py-2.5 sm:pl-4">
            <span className="font-bold">GST No.:</span> {gstNo || "—"}
          </div>

          <div className="border-b border-zinc-200 py-2.5 sm:border-r sm:pr-4">
            <span className="font-bold">Time Period:</span> {periodLabel}
          </div>
          <div className="border-b border-zinc-200 py-2.5 sm:pl-4">
            <span className="font-bold">Created By:</span> {createdBy || "—"}
          </div>

          <div className="col-span-1 border-b border-zinc-200 py-2.5 sm:col-span-2">
            <span className="font-bold">Address:</span> {address || "—"}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse border border-zinc-300 text-xs sm:text-sm">
            <thead>
              <tr className="bg-zinc-50 text-left font-bold text-zinc-900">
                <th className="border border-zinc-300 px-3 py-2">Date</th>
                <th className="border border-zinc-300 px-3 py-2">Description</th>
                <th className="border border-zinc-300 px-3 py-2 text-right">Debit</th>
                <th className="border border-zinc-300 px-3 py-2 text-right">Credit</th>
                <th className="border border-zinc-300 px-3 py-2">Dr or Cr</th>
                <th className="border border-zinc-300 px-3 py-2 text-right">Closing Balance</th>
              </tr>
            </thead>
            <tbody className="tabular">
              <tr>
                <td className="border border-zinc-300 px-3 py-2 font-bold" colSpan={2}>
                  Opening Balance
                </td>
                <td className="border border-zinc-300 px-3 py-2 text-right">{fmtAmount(openingBalance)}</td>
                <td className="border border-zinc-300 px-3 py-2 text-right text-zinc-400">—</td>
                <td className="border border-zinc-300 px-3 py-2">{openingBalance >= 0 ? "Dr" : "Cr"}</td>
                <td className="border border-zinc-300 px-3 py-2 text-right">{fmtAmount(openingBalance)}</td>
              </tr>

              {ledger.rows.map((r) => (
                <tr key={r.id}>
                  <td className="border border-zinc-300 px-3 py-2">{r.date}</td>
                  <td className="border border-zinc-300 px-3 py-2">{r.description}</td>
                  <td className="border border-zinc-300 px-3 py-2 text-right">
                    {r.debit ? fmtAmount(r.debit) : <span className="text-zinc-400">—</span>}
                  </td>
                  <td className="border border-zinc-300 px-3 py-2 text-right">
                    {r.credit ? fmtAmount(r.credit) : <span className="text-zinc-400">—</span>}
                  </td>
                  <td className="border border-zinc-300 px-3 py-2">{r.drOrCr}</td>
                  <td className="border border-zinc-300 px-3 py-2 text-right">{fmtAmount(r.closingBalance)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-zinc-50/70 font-bold text-zinc-950 tabular">
                <td className="border border-zinc-300 px-3 py-2.5" colSpan={2}>
                  Closing Balance / Total
                </td>
                <td className="border border-zinc-300 px-3 py-2.5 text-right">{fmtAmount(ledger.totalDebit)}</td>
                <td className="border border-zinc-300 px-3 py-2.5 text-right">{fmtAmount(ledger.totalCredit)}</td>
                <td className="border border-zinc-300 px-3 py-2.5">{ledger.drOrCr}</td>
                <td className="border border-zinc-300 px-3 py-2.5 text-right">{fmtAmount(ledger.closingBalance)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-5 flex justify-end">
          <table className="w-full max-w-sm border-collapse border border-zinc-300 text-xs sm:text-sm tabular">
            <tbody>
              <tr>
                <td className="border border-zinc-300 px-3 py-2 text-zinc-700">Total Debit</td>
                <td className="border border-zinc-300 px-3 py-2 text-right">{fmtAmount(ledger.totalDebit)}</td>
              </tr>
              <tr>
                <td className="border border-zinc-300 px-3 py-2 text-zinc-700">Total Credit</td>
                <td className="border border-zinc-300 px-3 py-2 text-right">{fmtAmount(ledger.totalCredit)}</td>
              </tr>
              <tr>
                <td className="border border-zinc-300 px-3 py-2 text-zinc-700">Closing Outstanding</td>
                <td className="border border-zinc-300 px-3 py-2 text-right font-bold">
                  {fmtAmount(ledger.closingBalance)} {ledger.drOrCr}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 text-xs text-zinc-500">
          <span>Generated {generatedStamp} · Computer-generated account statement</span>
          <button
            type="button"
            onClick={shareWhatsApp}
            className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
          >
            <Share2 size={12} /> Share Statement
          </button>
        </div>
      </div>
    </div>
  );
}
