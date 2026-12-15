"use client";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { downloadExcel } from "@/lib/export";
import { saleAmount } from "@/lib/calc";
import { todayISO } from "@/lib/format";
import type { AppData } from "@/lib/types";

/** Full backup: every table as Excel sheets, or raw JSON. */
export function Backup({ data }: { data: AppData }) {
  const excel = () => downloadExcel([
    { title: "Stock Entries", head: ["Date", "Category", "Product", "Size", "Sleeve", "Colour", "Qty", "Purchase Price", "Sale Price", "Remarks"],
      rows: data.stock.map((s) => [s.date, s.category, s.product, s.size, s.sleeve, s.colour, s.qty, s.purchasePrice, s.salePrice, s.remarks]) },
    { title: "Sales", head: ["Date", "Bill No", "Customer", "Category", "Product", "Size", "Sleeve", "Qty", "Price", "Amount", "Payment", "Cost/Pc"],
      rows: data.sales.map((s) => [s.date, s.billNo, s.customer, s.category, s.product, s.size, s.sleeve, s.qty, s.price, saleAmount(s), s.paymentMode, s.costPerPc ?? ""]) },
    { title: "Expenses", head: ["Date", "Head", "Description", "Amount", "Paid by"], rows: data.expenses.map((e) => [e.date, e.head, e.description, e.amount, e.paymentMode]) },
    { title: "Party Purchases", head: ["Date", "Party", "Bill No", "Amount", "Phone", "Market"], rows: data.partyBills.map((b) => [b.date, b.party, b.billNo, b.amount, b.phone, b.market]) },
    { title: "Party Payments", head: ["Date", "Party", "Amount", "Mode", "Remarks"], rows: data.partyPayments.map((p) => [p.date, p.party, p.amount, p.paymentMode, p.remarks]) },
    { title: "Categories", head: ["Category", "Sizes", "Products", "Half/Full sleeve"], rows: data.categories.map((c) => [c.name, c.sizes.join(", "), c.products.join(", "), c.sleeveSplit ? "Yes" : "No"]) },
  ], "fashion-fire-backup");
  const json = () => {
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `fashion-fire-backup-${todayISO()}.json`; a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={excel}><Download size={16} />Full backup (Excel)</Button>
      <Button variant="secondary" onClick={json}><Download size={16} />Backup (JSON)</Button>
    </div>
  );
}
