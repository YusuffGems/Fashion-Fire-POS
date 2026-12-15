"use client";
import { CheckCircle2, FileDown, MessageCircle, Share2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { generateClientInvoicePDF, shareBillOnWhatsApp } from "@/lib/billReceipt";
import type { Bill } from "@/lib/calc";
import { getShopProfile, money, prettyDate } from "@/lib/format";
import type { AppData } from "@/lib/types";

export function BillReceiptModal({
  data,
  bill,
  onClose,
}: {
  data: AppData;
  bill: Bill | null;
  onClose: () => void;
}) {
  if (!bill) return null;
  const shop = getShopProfile(data);
  const totalPcs = bill.items.reduce((a, b) => a + (Number(b.qty) || 0), 0);
  const mrpTotal =
    bill.mrpTotal ||
    bill.items.reduce((a, it) => a + (Number(it.qty) || 0) * ((Number(it.mrpPrice) > 0 ? Number(it.mrpPrice) : Number(it.price)) || 0), 0);
  const baseSubtotal =
    bill.subtotalBeforeRoundOff ||
    bill.items.reduce((a, it) => a + (Number(it.qty) || 0) * ((Number(it.basePrice) > 0 ? Number(it.basePrice) : Number(it.price)) || 0), 0);
  const roundOff = Math.round((baseSubtotal - bill.total) * 100) / 100;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-zinc-900">
        {/* Top confirmation bar */}
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={20} />
            <span className="text-sm font-bold">Client Invoice #{bill.billNo}</span>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Thermal / A5 Receipt Preview */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950">
            {/* Owner Brand Header */}
            <div className="flex items-center gap-3 border-b border-dashed border-zinc-300 pb-3 dark:border-zinc-700">
              {shop.logoDataUrl ? (
                <img
                  src={shop.logoDataUrl}
                  alt={shop.shopName}
                  className="h-12 w-12 rounded-xl object-cover ring-1 ring-zinc-200 dark:ring-zinc-700"
                />
              ) : (
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-600 text-lg font-black text-white">
                  {(shop.shopName || "FF").slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-extrabold uppercase tracking-tight">{shop.shopName}</div>
                {shop.address && <div className="text-xs text-zinc-500">{shop.address}</div>}
                <div className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                  {shop.phone && <span>Mob: {shop.phone}</span>}
                  {shop.instagram && <span>Insta: {shop.instagram}</span>}
                </div>
              </div>
            </div>

            {/* Client & Bill Meta */}
            <div className="mt-3 grid grid-cols-2 gap-1 text-xs">
              <div>
                <span className="text-zinc-500">Bill No:</span> <b>#{bill.billNo}</b>
              </div>
              <div className="text-right">
                <span className="text-zinc-500">Date:</span> <b>{prettyDate(bill.date)}</b>
              </div>
              <div>
                <span className="text-zinc-500">Client:</span> <b>{bill.customer || "Walk-in"}</b>
              </div>
              <div className="text-right">
                <span className="text-zinc-500">Paid via:</span> <b>{bill.paymentMode}</b>
              </div>
              {bill.customerPhone && (
                <div className="col-span-2">
                  <span className="text-zinc-500">Client Mobile:</span> <b>{bill.customerPhone}</b>
                </div>
              )}
            </div>

            {/* Itemized Table: Product / Size | MRP | Rate | Qty | Amount */}
            <div className="mt-3 overflow-x-auto border-t border-dashed border-zinc-300 pt-2.5 dark:border-zinc-700">
              <table className="w-full min-w-[360px] border-collapse text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 text-[11px] font-bold uppercase text-zinc-500 dark:border-zinc-800">
                    <th className="py-1.5 text-left">Product / Size</th>
                    <th className="px-1.5 py-1.5 text-right">MRP</th>
                    <th className="px-1.5 py-1.5 text-right">Rate</th>
                    <th className="px-1.5 py-1.5 text-center">Qty</th>
                    <th className="py-1.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800 tabular">
                  {bill.items.map((it, idx) => {
                    const qty = Number(it.qty) || 0;
                    const unitMrp = Number(it.mrpPrice) > 0 ? Number(it.mrpPrice) : Number(it.price) || 0;
                    const unitRate = Number(it.basePrice) > 0 ? Number(it.basePrice) : Number(it.price) || 0;
                    const lineRateTotal = qty * unitRate;
                    return (
                      <tr key={idx}>
                        <td className="py-2 pr-2">
                          <div className="font-semibold">
                            {idx + 1}. {it.product} · Size {it.size}
                            {it.sleeve ? ` (${it.sleeve})` : ""}
                          </div>
                          <div className="text-[10px] text-zinc-500">{it.category}</div>
                        </td>
                        <td className="px-1.5 py-2 text-right text-zinc-500">{money(unitMrp)}</td>
                        <td className="px-1.5 py-2 text-right font-semibold">{money(unitRate)}</td>
                        <td className="px-1.5 py-2 text-center font-semibold">{qty}</td>
                        <td className="py-2 text-right font-bold">{money(lineRateTotal)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Totals Breakdown including Total MRP, Separate Round-Off / Bargain & Final Bill Total */}
            <div className="mt-3 space-y-1.5 border-t border-dashed border-zinc-300 pt-3 dark:border-zinc-700 tabular">
              <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                <span>Total Quantity ({totalPcs} pcs) · Total MRP:</span>
                <span className="font-bold">{money(mrpTotal)}</span>
              </div>
              {roundOff !== 0 && (
                <>
                  <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                    <span>Items Subtotal:</span>
                    <span className="font-semibold">{money(baseSubtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-amber-700 dark:text-amber-300">
                    <span>Round-Off / Bargain:</span>
                    <span>{roundOff > 0 ? `-${money(roundOff)}` : `+${money(Math.abs(roundOff))}`}</span>
                  </div>
                </>
              )}
              <div className="flex items-center justify-between border-t border-zinc-200/80 pt-1.5 dark:border-zinc-800">
                <div className="text-sm font-bold">FINAL BILL TOTAL</div>
                <div className="text-2xl font-extrabold text-brand-600 dark:text-brand-400">
                  {money(bill.total)}
                </div>
              </div>
            </div>

            {shop.footerNote && (
              <p className="mt-3 border-t border-zinc-200/70 pt-2 text-center text-[11px] italic text-zinc-500 dark:border-zinc-800">
                {shop.footerNote}
              </p>
            )}
          </div>
        </div>

        {/* Share & Download Action Buttons */}
        <div className="safe-bottom space-y-2 border-t border-zinc-100 p-4 dark:border-zinc-800">
          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-700"
            size="lg"
            onClick={() => shareBillOnWhatsApp(bill, shop)}
          >
            <MessageCircle size={18} />
            Send Bill to Client on WhatsApp
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => generateClientInvoicePDF(bill, shop, "download")}>
              <FileDown size={16} /> Download PDF
            </Button>
            <Button variant="secondary" onClick={() => generateClientInvoicePDF(bill, shop, "share")}>
              <Share2 size={16} /> Share PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
