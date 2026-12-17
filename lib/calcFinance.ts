import type { AppData, PartyBill, PartyPayment, Sale, StockItem, WithId } from "./types";
import { addMonths, daysInMonth, fromISO, fyStart, monthKey, toISO } from "./format";
import { categories, costFor, LOW_STOCK_THRESHOLD, stockLines } from "./calcStock";

export const saleAmount = (s: Sale) => (Number(s.qty) || 0) * (Number(s.price) || 0);

const SKIP_HALF_MRP_REGEX = /baniyan|banian|inner|trunk|brief|vest|underwear|socks|boxer/i;

function buildStockLookup(stock: WithId<StockItem>[]) {
  const byExact = new Map<string, WithId<StockItem>>();
  const byProduct = new Map<string, WithId<StockItem>>();
  for (const st of stock) {
    const exactKey = `${st.category}||${st.product}||${st.size || ""}`;
    const prodKey = `${st.category}||${st.product}||`;
    if (!byExact.has(exactKey)) byExact.set(exactKey, st);
    if (!byProduct.has(prodKey)) byProduct.set(prodKey, st);
  }
  return { byExact, byProduct };
}

function findMatchedStock(
  lookup: ReturnType<typeof buildStockLookup>,
  s: Sale
) {
  return (
    lookup.byExact.get(`${s.category}||${s.product}||${s.size || ""}`) ??
    lookup.byProduct.get(`${s.category}||${s.product}||`)
  );
}

function getUnitCost(
  d: AppData,
  lookup: ReturnType<typeof buildStockLookup>,
  s: Sale
): { mrp: number; costPerPc: number } {
  const matchedStock = findMatchedStock(lookup, s);
  const saleMrp = Number(s.mrpPrice ?? (s as { mrp?: number }).mrp ?? 0);
  const stockMrp = Number(matchedStock?.mrp ?? 0);
  const mrp = saleMrp > 0 ? saleMrp : stockMrp;

  const isInnerwear =
    SKIP_HALF_MRP_REGEX.test(s.category) || SKIP_HALF_MRP_REGEX.test(s.product);

  const actualCost = Number(
    s.costPerPc ??
      (matchedStock as { purchasePrice?: number } | undefined)?.purchasePrice ??
      costFor(d, s.category, s.product, s.size)
  );

  // Innerwear uses actual purchase cost; regular wear uses MRP / 2
  const costPerPc = !isInnerwear && mrp > 0 ? mrp / 2 : actualCost;

  return { mrp, costPerPc };
}

export function saleCost(d: AppData, s: Sale) {
  const lookup = buildStockLookup(d.stock);
  const { costPerPc } = getUnitCost(d, lookup, s);
  return (Number(s.qty) || 0) * costPerPc;
}

export const saleProfit = (d: AppData, s: Sale) => saleAmount(s) - saleCost(d, s);

export interface CategoryTotal {
  name: string;
  inQty: number;
  sold: number;
  balance: number;
  costValue: number;
  sales: number;
  profit: number;
  lowCount: number;
}

export function categoryTotals(d: AppData): CategoryTotal[] {
  const lines = stockLines(d);
  return categories(d).map((c) => {
    const ls = lines.filter((l) => l.category === c.name);
    const ss = d.sales.filter((s) => s.category === c.name);
    return {
      name: c.name,
      inQty: ls.reduce((a, l) => a + l.inQty, 0),
      sold: ls.reduce((a, l) => a + l.sold, 0),
      balance: ls.reduce((a, l) => a + l.balance, 0),
      costValue: ls.reduce((a, l) => a + l.costValue, 0),
      sales: ss.reduce((a, s) => a + saleAmount(s), 0),
      profit: ss.reduce((a, s) => a + saleProfit(d, s), 0),
      lowCount: ls.filter((l) => l.balance < LOW_STOCK_THRESHOLD).length,
    };
  });
}

export interface Metrics {
  pcs: number;
  billsCount: number;
  sales: number;
  cash: number;
  gpay: number;
  card: number;
  otherDigital: number;
  credit: number;
  grossProfit: number;
  expenses: number;
  partyPayments: number;
  netProfit: number;
}

const inRange = (s: string, from: string, to: string) => !!s && s >= from && s <= to;

export function metrics(d: AppData, from: string, to: string): Metrics {
  const ss = d.sales.filter((s) => inRange(s.date, from, to));
  const sales = ss.reduce((a, s) => a + saleAmount(s), 0);
  const cash = ss.filter((s) => /cash/i.test(s.paymentMode)).reduce((a, s) => a + saleAmount(s), 0);
  const gpay = ss.filter((s) => /gpay|google\s*pay|upi|phonepe|paytm/i.test(s.paymentMode)).reduce((a, s) => a + saleAmount(s), 0);
  const card = ss.filter((s) => /card|debit|credit\s*card/i.test(s.paymentMode)).reduce((a, s) => a + saleAmount(s), 0);
  const credit = ss.filter((s) => /^credit$|due|udhar/i.test(s.paymentMode.trim())).reduce((a, s) => a + saleAmount(s), 0);
  const otherDigital = Math.max(0, sales - cash - gpay - card - credit);

  const billKeys = new Set(ss.map((s) => `${s.date}|${s.billNo}`));
  const grossProfit = ss.reduce((a, s) => a + saleProfit(d, s), 0);
  const expenses = d.expenses.filter((e) => inRange(e.date, from, to)).reduce((a, e) => a + (Number(e.amount) || 0), 0);
  const partyPayments = d.partyPayments.filter((p) => inRange(p.date, from, to)).reduce((a, p) => a + (Number(p.amount) || 0), 0);
  return {
    pcs: ss.reduce((a, s) => a + (Number(s.qty) || 0), 0),
    billsCount: billKeys.size,
    sales,
    cash,
    gpay,
    card,
    otherDigital,
    credit,
    grossProfit,
    expenses,
    partyPayments,
    netProfit: grossProfit - expenses,
  };
}

export function sumMetrics(list: Metrics[]): Metrics {
  const z: Metrics = {
    pcs: 0, billsCount: 0, sales: 0, cash: 0, gpay: 0, card: 0,
    otherDigital: 0, credit: 0, grossProfit: 0, expenses: 0, partyPayments: 0, netProfit: 0,
  };
  for (const m of list) for (const k of Object.keys(z) as (keyof Metrics)[]) z[k] += m[k];
  return z;
}

export const monthRange = (ym: string) => [`${ym}-01`, `${ym}-${String(daysInMonth(ym)).padStart(2, "0")}`] as const;

export function dailyRows(d: AppData, ym: string) {
  return Array.from({ length: daysInMonth(ym) }, (_, i) => {
    const date = `${ym}-${String(i + 1).padStart(2, "0")}`;
    return { date, ...metrics(d, date, date) };
  });
}

export function customDateRows(d: AppData, from: string, to: string) {
  const rows: ({ date: string } & Metrics)[] = [];
  if (!from || !to || from > to) return rows;
  let cur = fromISO(from);
  let guard = 0;
  while (toISO(cur) <= to && guard < 366) {
    const dt = toISO(cur);
    rows.push({ date: dt, ...metrics(d, dt, dt) });
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return rows;
}

export function weeklyRows(d: AppData, ym: string) {
  const [from0, to0] = monthRange(ym);
  const rows: ({ week: number; from: string; to: string } & Metrics)[] = [];
  let start = fromISO(from0);
  let w = 1;
  while (toISO(start) <= to0) {
    const end = new Date(start);
    end.setDate(end.getDate() + ((7 - end.getDay()) % 7));
    const to = toISO(end) > to0 ? to0 : toISO(end);
    rows.push({ week: w++, from: toISO(start), to, ...metrics(d, toISO(start), to) });
    start = fromISO(to);
    start.setDate(start.getDate() + 1);
  }
  return rows;
}

export function monthlyRows(d: AppData, ym: string) {
  const s = fyStart(ym);
  return Array.from({ length: 12 }, (_, i) => {
    const m = addMonths(s, i);
    const [f, t] = monthRange(m);
    return { month: m, ...metrics(d, f, t) };
  });
}

export interface PartyRow {
  party: string; phone: string; market: string; bills: number; firstDate: string; lastDate: string; lastBillNo: string;
  purchase: number; paid: number; outstanding: number; lastPayment: string;
}

export function partyNames(d: AppData) {
  const names: string[] = [];
  for (const b of d.partyBills) if (b.party && !names.includes(b.party)) names.push(b.party);
  for (const p of d.partyPayments) if (p.party && !names.includes(p.party)) names.push(p.party);
  return names;
}

export function partySummary(d: AppData): PartyRow[] {
  return partyNames(d).map((name) => {
    const bills = d.partyBills.filter((b) => b.party === name).sort((a, b) => a.date.localeCompare(b.date));
    const pays = d.partyPayments.filter((p) => p.party === name).sort((a, b) => a.date.localeCompare(b.date));
    const purchase = bills.reduce((a, b) => a + (Number(b.amount) || 0), 0);
    const paid = pays.reduce((a, p) => a + (Number(p.amount) || 0), 0);
    const last = bills[bills.length - 1];
    const withInfo = bills.find((b) => b.phone || b.market);
    return {
      party: name, phone: withInfo?.phone ?? "", market: withInfo?.market ?? "", bills: bills.length,
      firstDate: bills[0]?.date ?? "", lastDate: last?.date ?? "", lastBillNo: last?.billNo ?? "",
      purchase, paid, outstanding: purchase - paid, lastPayment: pays[pays.length - 1]?.date ?? "",
    };
  });
}

export function paymentsWithBalance(d: AppData) {
  const sorted = [...d.partyPayments].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const paidSoFar = new Map<string, number>();
  const purchase = new Map<string, number>();
  for (const b of d.partyBills) purchase.set(b.party, (purchase.get(b.party) ?? 0) + (Number(b.amount) || 0));
  return sorted.map((p) => {
    const ps = (paidSoFar.get(p.party) ?? 0) + (Number(p.amount) || 0);
    paidSoFar.set(p.party, ps);
    return { ...p, outstandingAfter: (purchase.get(p.party) ?? 0) - ps };
  });
}

export function partyMonthly(d: AppData, ym: string) {
  const s = fyStart(ym);
  return Array.from({ length: 12 }, (_, i) => {
    const m = addMonths(s, i);
    const [, t] = monthRange(m);
    const sumB = (f: (b: WithId<PartyBill>) => boolean) => d.partyBills.filter(f).reduce((a, b) => a + (Number(b.amount) || 0), 0);
    const sumP = (f: (p: WithId<PartyPayment>) => boolean) => d.partyPayments.filter(f).reduce((a, p) => a + (Number(p.amount) || 0), 0);
    return {
      month: m,
      purchases: sumB((b) => monthKey(b.date) === m),
      payments: sumP((p) => monthKey(p.date) === m),
      outstanding: sumB((b) => !!b.date && b.date <= t) - sumP((p) => !!p.date && p.date <= t),
    };
  });
}

export interface ProductProfitRow {
  product: string;
  category: string;
  size: string;
  qty: number;
  mrp: number;
  costPerPc: number;
  avgSellPrice: number;
  sales: number;
  costTotal: number;
  netProfit: number;
}

export function productProfitRows(
  d: AppData,
  from: string,
  to: string
): ProductProfitRow[] {
  const ss = d.sales.filter((s) => inRange(s.date, from, to));
  const lookup = buildStockLookup(d.stock);
  const map = new Map<
    string,
    {
      product: string;
      category: string;
      size: string;
      qty: number;
      mrpSum: number;
      mrpCount: number;
      sales: number;
      costTotal: number;
      netProfit: number;
    }
  >();

  for (const s of ss) {
    const { mrp, costPerPc } = getUnitCost(d, lookup, s);

    const qty = Number(s.qty) || 0;
    const lineSales = saleAmount(s);
    const lineCost = qty * costPerPc;
    const lineProfit = lineSales - lineCost;

    const key = `${s.category}||${s.product}||${s.size || "-"}`;
    const cur = map.get(key) ?? {
      product: s.product,
      category: s.category,
      size: s.size || "-",
      qty: 0,
      mrpSum: 0,
      mrpCount: 0,
      sales: 0,
      costTotal: 0,
      netProfit: 0,
    };

    cur.qty += qty;
    if (mrp > 0) {
      cur.mrpSum += mrp * qty;
      cur.mrpCount += qty;
    }
    cur.sales += lineSales;
    cur.costTotal += lineCost;
    cur.netProfit += lineProfit;
    map.set(key, cur);
  }

  return Array.from(map.values())
    .map((r) => {
      const avgMrp = r.mrpCount > 0 ? r.mrpSum / r.mrpCount : 0;
      const costPerPc = r.qty > 0 ? r.costTotal / r.qty : 0;
      const avgSellPrice = r.qty > 0 ? r.sales / r.qty : 0;
      return {
        product: r.product,
        category: r.category,
        size: r.size,
        qty: r.qty,
        mrp: avgMrp,
        costPerPc,
        avgSellPrice,
        sales: r.sales,
        costTotal: r.costTotal,
        netProfit: r.netProfit,
      };
    })
    .sort((a, b) => b.netProfit - a.netProfit);
}