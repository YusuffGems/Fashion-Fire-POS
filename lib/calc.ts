// Barrel export for all business calculations (modularized into calcStock & calcFinance)
export * from "./calcStock";
export * from "./calcFinance";

import type { AppData, Sale, WithId } from "./types";
import { addMonths, daysInMonth, fyStart, monthKey, todayISO } from "./format";
import { listItems, LOW_STOCK_THRESHOLD, stockLines } from "./calcStock";
import { metrics, monthRange, partySummary, saleAmount, saleProfit } from "./calcFinance";

export function expenseByHead(d: AppData, ym: string) {
  const heads = [...listItems(d, "expense")];
  const ex = d.expenses.filter((e) => monthKey(e.date) === ym);
  for (const e of ex) if (!heads.includes(e.head)) heads.push(e.head);
  return heads.map((h) => ({ head: h, amount: ex.filter((e) => e.head === h).reduce((a, e) => a + (Number(e.amount) || 0), 0) }));
}

export function expenseDaily(d: AppData, ym: string) {
  return Array.from({ length: daysInMonth(ym) }, (_, i) => {
    const date = `${ym}-${String(i + 1).padStart(2, "0")}`;
    const ex = d.expenses.filter((e) => e.date === date);
    return { date, entries: ex.length, amount: ex.reduce((a, e) => a + (Number(e.amount) || 0), 0) };
  });
}

export function expenseMonthly(d: AppData, ym: string) {
  const s = fyStart(ym);
  return Array.from({ length: 12 }, (_, i) => {
    const m = addMonths(s, i);
    const ex = d.expenses.filter((e) => monthKey(e.date) === m);
    return { month: m, entries: ex.length, amount: ex.reduce((a, e) => a + (Number(e.amount) || 0), 0) };
  });
}

export interface Bill {
  key: string;
  date: string;
  billNo: number;
  customer: string;
  customerPhone: string;
  paymentMode: string;
  items: WithId<Sale>[];
  mrpTotal: number;
  subtotalBeforeRoundOff: number;
  /** Positive means discount/round-off reduced bill; negative means rounded up */
  roundOff: number;
  total: number;
  profit: number;
}

export function bills(d: AppData): Bill[] {
  const m = new Map<string, Bill>();
  for (const s of d.sales) {
    const k = `${s.date}|${s.billNo}`;
    const b = m.get(k) ?? {
      key: k,
      date: s.date,
      billNo: s.billNo,
      customer: s.customer || "",
      customerPhone: s.customerPhone || "",
      paymentMode: s.paymentMode,
      items: [],
      mrpTotal: 0,
      subtotalBeforeRoundOff: 0,
      roundOff: 0,
      total: 0,
      profit: 0,
    };
    b.items.push(s);
    const qty = Number(s.qty) || 0;
    const unitMrp = Number(s.mrpPrice) > 0 ? Number(s.mrpPrice) : Number(s.price) || 0;
    const unitBase = Number(s.basePrice) > 0 ? Number(s.basePrice) : Number(s.price) || 0;
    b.mrpTotal += qty * unitMrp;
    b.subtotalBeforeRoundOff += qty * unitBase;
    b.total += saleAmount(s);
    b.profit += saleProfit(d, s);
    if (!b.customer && s.customer) b.customer = s.customer;
    if (!b.customerPhone && s.customerPhone) b.customerPhone = s.customerPhone;
    m.set(k, b);
  }
  for (const b of m.values()) {
    b.roundOff = Math.round((b.subtotalBeforeRoundOff - b.total) * 100) / 100;
  }
  return [...m.values()].sort((a, b) => b.date.localeCompare(a.date) || b.billNo - a.billNo);
}

export function nextBillNo(d: AppData) {
  return d.sales.reduce((a, s) => Math.max(a, Number(s.billNo) || 0), 0) + 1;
}

export interface CustomerSummary {
  id?: number;
  name: string;
  phone: string;
  notes: string;
  billsCount: number;
  totalSpent: number;
  totalPcs: number;
  lastVisit: string;
}

export function customerDirectory(d: AppData): CustomerSummary[] {
  const map = new Map<string, CustomerSummary>();
  for (const c of d.customers || []) {
    const phoneKey = (c.phone || "").replace(/\s+/g, "");
    const key = phoneKey || `name:${c.name.toLowerCase()}`;
    map.set(key, {
      id: c.id,
      name: c.name || "Walk-in Customer",
      phone: c.phone || "",
      notes: c.notes || "",
      billsCount: 0,
      totalSpent: 0,
      totalPcs: 0,
      lastVisit: c.createdAt || "",
    });
  }
  for (const b of bills(d)) {
    const phoneClean = (b.customerPhone || "").replace(/\s+/g, "");
    if (!phoneClean && !b.customer) continue;
    const key = phoneClean || `name:${b.customer.toLowerCase()}`;
    const existing = map.get(key) ?? {
      name: b.customer || "Customer",
      phone: b.customerPhone || "",
      notes: "",
      billsCount: 0,
      totalSpent: 0,
      totalPcs: 0,
      lastVisit: "",
    };
    if (!existing.name && b.customer) existing.name = b.customer;
    if (!existing.phone && b.customerPhone) existing.phone = b.customerPhone;
    existing.billsCount += 1;
    existing.totalSpent += b.total;
    existing.totalPcs += b.items.reduce((a, it) => a + (Number(it.qty) || 0), 0);
    if (!existing.lastVisit || b.date > existing.lastVisit) existing.lastVisit = b.date;
    map.set(key, existing);
  }
  return [...map.values()].sort((a, b) => b.totalSpent - a.totalSpent || (b.lastVisit || "").localeCompare(a.lastVisit || ""));
}

export function dashboard(d: AppData) {
  const lines = stockLines(d);
  const today = todayISO();
  const ym = today.slice(0, 7);
  const [mf, mt] = monthRange(ym);
  const month = metrics(d, mf, mt);
  const parties = partySummary(d);
  const totalSales = d.sales.reduce((a, s) => a + saleAmount(s), 0);
  const grossProfit = d.sales.reduce((a, s) => a + saleProfit(d, s), 0);
  const totalExpenses = d.expenses.reduce((a, e) => a + (Number(e.amount) || 0), 0);
  return {
    stockIn: lines.reduce((a, l) => a + l.inQty, 0),
    sold: lines.reduce((a, l) => a + l.sold, 0),
    balance: lines.reduce((a, l) => a + l.balance, 0),
    stockValue: lines.reduce((a, l) => a + l.costValue, 0),
    totalSales,
    grossProfit,
    overallNetProfit: grossProfit - totalExpenses,
    today: metrics(d, today, today),
    month,
    dues: parties.reduce((a, p) => a + p.outstanding, 0),
    lowStock: lines.filter((l) => l.balance < LOW_STOCK_THRESHOLD).length,
    customersCount: customerDirectory(d).length,
  };
}
