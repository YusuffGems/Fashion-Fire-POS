"use client";
import { Plus, Repeat, RotateCcw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DataGate } from "@/components/ui/DataGate";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { useToast } from "@/components/ui/Toast";
import { SaleForm } from "@/components/sales/SaleForm";
import { SalesList } from "@/components/sales/SalesList";
import { BillReceiptModal } from "@/components/sales/BillReceiptModal";
import { ExchangeForm } from "@/components/sales/ExchangeForm";
import { api, useData } from "@/lib/api";
import { saleAmount, saleProfit, type Bill } from "@/lib/calc";
import { currentMonth, money, prettyDate, prettyMonth } from "@/lib/format";
import type { AppData } from "@/lib/types";

function SalesPage({ data }: { data: AppData }) {
  const params = useSearchParams();
  const router = useRouter();
  const { refresh } = useData();
  const toast = useToast();
  const [month, setMonth] = useState(currentMonth());
  const [activeBill, setActiveBill] = useState<Bill | null>(null);
  const [exchangeSourceBill, setExchangeSourceBill] = useState<Bill | null>(null);
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const open = params.get("new") === "1";
  const close = () => router.replace("/sales");

  async function resetAllSalesOnly() {
    if (data.sales.length === 0) {
      return toast("No sales records to reset");
    }
    if (
      !confirm(
        `Reset ALL ${data.sales.length} sales bill entries ONLY? Your Stock, Categories, Customers, Expenses, and Party Dues will NOT be deleted.`
      )
    ) {
      return;
    }
    setResetting(true);
    try {
      const res = await api.clear("sales");
      await refresh();
      toast(`Reset ${res.deleted || data.sales.length} sales entries. Stock & other data kept intact.`);
    } catch (e) {
      toast((e as Error).message || "Reset failed", "err");
    } finally {
      setResetting(false);
    }
  }

  const exportTables = () => {
    const rows = data.sales
      .filter((s) => s.date.startsWith(month))
      .sort((a, b) => a.date.localeCompare(b.date) || a.billNo - b.billNo);
    return [
      {
        title: `Sales Register — ${prettyMonth(month)}`,
        head: ["Date", "Bill", "Customer", "Mobile", "Category", "Product", "Size", "Sleeve", "Qty", "MRP", "Final Price", "Amount", "Mode", "Profit"],
        numeric: [8, 9, 10, 11, 13],
        rows: rows.map((s) => [
          prettyDate(s.date),
          s.billNo,
          s.customer,
          s.customerPhone || "",
          s.category,
          s.product,
          s.size,
          s.sleeve,
          s.qty,
          money(s.mrpPrice || s.price),
          money(s.price),
          money(saleAmount(s)),
          s.paymentMode,
          money(saleProfit(data, s)),
        ]),
        foot: [
          "TOTAL",
          "",
          "",
          "",
          "",
          "",
          "",
          "",
          rows.reduce((a, s) => a + s.qty, 0),
          "",
          "",
          money(rows.reduce((a, s) => a + saleAmount(s), 0)),
          "",
          money(rows.reduce((a, s) => a + saleProfit(data, s), 0)),
        ],
      },
    ];
  };

  return (
    <>
      <PageHeader
        title="Billing & Sales"
        subtitle="Multi-MRP selection, client bills, exchanges & WhatsApp/PDF sharing"
        actions={
          <>
            <ExportButtons build={exportTables} fileName="fashion-fire-sales" landscape />
            <Button
              size="sm"
              variant="danger"
              disabled={resetting || data.sales.length === 0}
              onClick={resetAllSalesOnly}
            >
              <RotateCcw size={15} />
              {resetting ? "Resetting…" : "Reset Sales Only"}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => { setExchangeSourceBill(null); setExchangeOpen(true); }}><Repeat size={16} />Exchange</Button>
            <Button size="sm" onClick={() => router.push("/sales?new=1")}>
              <Plus size={16} />
              New Bill
            </Button>
          </>
        }
      />
      <SalesList data={data} month={month} setMonth={setMonth} onViewBill={(b) => setActiveBill(b)} onExchangeBill={(b) => { setExchangeSourceBill(b); setExchangeOpen(true); }} />
      {open && (
        <SaleForm
          data={data}
          open={open}
          onClose={close}
          onBillCreated={(b) => setActiveBill(b)}
        />
      )}
      <BillReceiptModal data={data} bill={activeBill} onClose={() => setActiveBill(null)} />
      <ExchangeForm data={data} open={exchangeOpen} onClose={() => setExchangeOpen(false)} sourceBill={exchangeSourceBill} onBillCreated={(b) => setActiveBill(b)} />
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <DataGate>{(d) => <SalesPage data={d} />}</DataGate>
    </Suspense>
  );
}
