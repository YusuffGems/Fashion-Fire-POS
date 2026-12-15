import type { AppData, Category, WithId } from "./types";

export const LOW_STOCK_THRESHOLD = 10;

export function categories(d: AppData): WithId<Category>[] {
  return [...d.categories].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || a.name.localeCompare(b.name));
}

export function category(d: AppData, name: string) {
  return d.categories.find((c) => c.name === name);
}

export function listItems(d: AppData, name: "sleeve" | "payment" | "expense"): string[] {
  const raw = d.lists.find((l) => l.name === name)?.items ?? [];
  if (name === "payment") {
    return Array.from(new Set(["Cash", "GPay", "Card", ...raw]));
  }
  return raw;
}

export function isSleeveSplit(d: AppData, cat: string) {
  return !!category(d, cat)?.sleeveSplit;
}

const keyOf = (d: AppData, cat: string, prod: string, size: string, sleeve: string) =>
  [cat, prod, String(size), isSleeveSplit(d, cat) ? sleeve || "" : ""].join("|");

export interface StockLine {
  key: string;
  category: string;
  product: string;
  size: string;
  sleeve: string;
  inQty: number;
  sold: number;
  balance: number;
  avgCost: number;
  costValue: number;
  salePrice: number;
  salePrices: number[];
  isLowStock: boolean;
}

export function stockLines(d: AppData): StockLine[] {
  const map = new Map<string, StockLine & { costSum: number; priceSet: Set<number> }>();
  for (const s of d.stock) {
    const k = keyOf(d, s.category, s.product, s.size, s.sleeve);
    const cur = map.get(k) ?? {
      key: k,
      category: s.category,
      product: s.product,
      size: String(s.size),
      sleeve: isSleeveSplit(d, s.category) ? s.sleeve : "",
      inQty: 0,
      sold: 0,
      balance: 0,
      avgCost: 0,
      costValue: 0,
      salePrice: 0,
      salePrices: [],
      isLowStock: false,
      costSum: 0,
      priceSet: new Set<number>(),
    };
    cur.inQty += Number(s.qty) || 0;
    cur.costSum += (Number(s.qty) || 0) * (Number(s.purchasePrice) || 0);
    const sp = Number(s.salePrice) || 0;
    if (sp > 0) {
      cur.salePrice = sp;
      cur.priceSet.add(sp);
    }
    map.set(k, cur);
  }
  for (const s of d.sales) {
    let k = keyOf(d, s.category, s.product, s.size, s.sleeve);
    if (!map.has(k)) {
      const k0 = keyOf(d, s.category, s.product, s.size, "");
      if (map.has(k0)) k = k0;
    }
    const cur = map.get(k) ?? {
      key: k,
      category: s.category,
      product: s.product,
      size: String(s.size),
      sleeve: isSleeveSplit(d, s.category) ? s.sleeve : "",
      inQty: 0,
      sold: 0,
      balance: 0,
      avgCost: 0,
      costValue: 0,
      salePrice: 0,
      salePrices: [],
      isLowStock: false,
      costSum: 0,
      priceSet: new Set<number>(),
    };
    cur.sold += Number(s.qty) || 0;
    map.set(k, cur);
  }
  const order = new Map(categories(d).map((c, i) => [c.name, i]));
  return [...map.values()]
    .map(({ costSum, priceSet, ...l }) => {
      const avgCost = l.inQty ? costSum / l.inQty : 0;
      const balance = l.inQty - l.sold;
      const salePrices = [...priceSet].sort((a, b) => a - b);
      return {
        ...l,
        salePrices,
        avgCost,
        balance,
        costValue: balance * avgCost,
        isLowStock: balance < LOW_STOCK_THRESHOLD,
      };
    })
    .sort((a, b) => {
      const ca = category(d, a.category),
        cb = category(d, b.category);
      return (
        (order.get(a.category) ?? 99) - (order.get(b.category) ?? 99) ||
        (ca?.products.indexOf(a.product) ?? 0) - (cb?.products.indexOf(b.product) ?? 0) ||
        (ca?.sizes.indexOf(a.size) ?? 0) - (cb?.sizes.indexOf(b.size) ?? 0) ||
        a.sleeve.localeCompare(b.sleeve)
      );
    });
}

export function mrpOptionsFor(d: AppData, cat: string, prod: string, size?: string, sleeve?: string): number[] {
  const prices = new Set<number>();
  for (const s of d.stock) {
    if (s.category !== cat || s.product !== prod) continue;
    if (size && String(s.size) !== String(size)) continue;
    if (sleeve && isSleeveSplit(d, cat) && s.sleeve && s.sleeve !== sleeve) continue;
    const sp = Number(s.salePrice) || 0;
    if (sp > 0) prices.add(sp);
  }
  if (prices.size === 0 && size) {
    for (const s of d.stock) {
      if (s.category === cat && s.product === prod) {
        const sp = Number(s.salePrice) || 0;
        if (sp > 0) prices.add(sp);
      }
    }
  }
  return [...prices].sort((a, b) => a - b);
}

export function costFor(d: AppData, cat: string, prod: string, size: string) {
  let q = 0,
    v = 0;
  for (const s of d.stock)
    if (s.category === cat && s.product === prod && String(s.size) === String(size)) {
      q += Number(s.qty) || 0;
      v += (Number(s.qty) || 0) * (Number(s.purchasePrice) || 0);
    }
  return q ? v / q : 0;
}

export function balanceFor(d: AppData, cat: string, prod: string, size: string, sleeve: string) {
  const lines = stockLines(d);
  const k = keyOf(d, cat, prod, size, sleeve);
  const k0 = keyOf(d, cat, prod, size, "");
  return (lines.find((l) => l.key === k) ?? lines.find((l) => l.key === k0))?.balance ?? 0;
}

export interface Matrix {
  sizes: string[];
  rows: { label: string; cells: number[]; total: number; inQty: number; sold: number; italic?: boolean }[];
  totals: number[];
  total: number;
}

export function productSizeMatrix(d: AppData, catName: string): Matrix {
  const c = category(d, catName);
  const lines = stockLines(d).filter((l) => l.category === catName);
  const sizes = [...(c?.sizes ?? [])];
  for (const l of lines) if (!sizes.includes(l.size)) sizes.push(l.size);
  const products = [...(c?.products ?? [])];
  for (const l of lines) if (!products.includes(l.product)) products.push(l.product);
  const rows: Matrix["rows"] = products.map((p) => {
    const cells = sizes.map((sz) => lines.filter((l) => l.product === p && l.size === sz).reduce((a, l) => a + l.balance, 0));
    const pl = lines.filter((l) => l.product === p);
    return { label: p, cells, total: cells.reduce((a, b) => a + b, 0), inQty: pl.reduce((a, l) => a + l.inQty, 0), sold: pl.reduce((a, l) => a + l.sold, 0) };
  });
  if (c?.sleeveSplit)
    for (const sl of ["Half Sleeve", "Full Sleeve"]) {
      const cells = sizes.map((sz) => lines.filter((l) => l.size === sz && l.sleeve === sl).reduce((a, l) => a + l.balance, 0));
      const sll = lines.filter((l) => l.sleeve === sl);
      rows.push({ label: `of which ${sl}`, cells, total: cells.reduce((a, b) => a + b, 0), inQty: sll.reduce((a, l) => a + l.inQty, 0), sold: sll.reduce((a, l) => a + l.sold, 0), italic: true });
    }
  const totals = sizes.map((sz) => lines.filter((l) => l.size === sz).reduce((a, l) => a + l.balance, 0));
  return { sizes, rows, totals, total: totals.reduce((a, b) => a + b, 0) };
}
