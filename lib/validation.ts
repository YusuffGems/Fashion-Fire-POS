import type { Collection } from "./types";

const MAX_STR = 300;
const MAX_LOGO_LEN = 350_000;

function cleanStr(v: unknown, maxLen = MAX_STR): string {
  if (typeof v !== "string") return "";
  return v.replace(/[<>]/g, "").trim().slice(0, maxLen);
}

function cleanNum(v: unknown, min = 0, max = 10_000_000): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.min(max, Math.max(min, n));
}

function cleanDate(v: unknown): string {
  const s = cleanStr(v, 20);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  return new Date().toISOString().slice(0, 10);
}

export function validateRecord(collection: Collection, raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Invalid request payload");
  }
  const r = raw as Record<string, unknown>;

  switch (collection) {
    case "categories": {
      const name = cleanStr(r.name, 80);
      if (!name) throw new Error("Category name is required");
      const sizes = Array.isArray(r.sizes) ? r.sizes.map((s) => cleanStr(s, 30)).filter(Boolean) : [];
      const products = Array.isArray(r.products) ? r.products.map((p) => cleanStr(p, 100)).filter(Boolean) : [];
      return {
        name,
        sort: cleanNum(r.sort, 0, 9999),
        sizes,
        products,
        sleeveSplit: Boolean(r.sleeveSplit),
      };
    }

    case "lists": {
      const name = cleanStr(r.name, 30);
      if (!["sleeve", "payment", "expense"].includes(name)) {
        throw new Error("Invalid list type");
      }
      const items = Array.isArray(r.items) ? r.items.map((x) => cleanStr(x, 60)).filter(Boolean) : [];
      return { name, items };
    }

    case "stock": {
      const category = cleanStr(r.category, 80);
      const product = cleanStr(r.product, 100);
      const size = cleanStr(r.size, 30);
      const qty = cleanNum(r.qty, -100_000, 100_000);
      if (!category || !product || !size) throw new Error("Category, product, and size are required");
      if (qty === 0) throw new Error("Quantity cannot be zero");
      return {
        date: cleanDate(r.date),
        category,
        product,
        size,
        sleeve: cleanStr(r.sleeve, 40),
        colour: cleanStr(r.colour, 40),
        qty,
        purchasePrice: cleanNum(r.purchasePrice, 0, 1_000_000),
        salePrice: cleanNum(r.salePrice, 0, 1_000_000),
        remarks: cleanStr(r.remarks, 250),
      };
    }

    case "sales": {
      const category = cleanStr(r.category, 80);
      const product = cleanStr(r.product, 100);
      const size = cleanStr(r.size, 30);
      const qty = cleanNum(r.qty, 1, 10_000);
      if (!category || !product || !size) throw new Error("Category, product, and size are required");
      const price = cleanNum(r.price, -1_000_000, 1_000_000);
      const mrpPrice = r.mrpPrice !== undefined ? cleanNum(r.mrpPrice, 0, 1_000_000) : price;
      const basePrice = r.basePrice !== undefined ? cleanNum(r.basePrice, 0, 1_000_000) : price;
      return {
        date: cleanDate(r.date),
        billNo: cleanNum(r.billNo, 1, 10_000_000),
        customer: cleanStr(r.customer, 100),
        customerPhone: cleanStr(r.customerPhone, 25),
        category,
        product,
        size,
        sleeve: cleanStr(r.sleeve, 40),
        qty,
        mrpPrice,
        basePrice,
        price,
        paymentMode: cleanStr(r.paymentMode, 40) || "Cash",
        costPerPc: r.costPerPc !== undefined ? cleanNum(r.costPerPc, 0, 1_000_000) : undefined,
        remarks: cleanStr(r.remarks, 250),
      };
    }

    case "customers": {
      const name = cleanStr(r.name, 100) || "Customer";
      const phone = cleanStr(r.phone, 25);
      if (!name && !phone) throw new Error("Customer name or mobile number is required");
      return {
        name,
        phone,
        notes: cleanStr(r.notes, 250),
        createdAt: cleanDate(r.createdAt),
      };
    }

    case "shopProfile": {
      const logo = typeof r.logoDataUrl === "string" && r.logoDataUrl.startsWith("data:image/")
        ? r.logoDataUrl.slice(0, MAX_LOGO_LEN)
        : "";
      return {
        shopName: cleanStr(r.shopName, 100) || "Fashion Fire",
        tagline: cleanStr(r.tagline, 120),
        address: cleanStr(r.address, 250),
        phone: cleanStr(r.phone, 30),
        instagram: cleanStr(r.instagram, 60),
        logoDataUrl: logo,
        footerNote: cleanStr(r.footerNote, 250),
      };
    }

    case "expenses": {
      const head = cleanStr(r.head, 80);
      const amount = cleanNum(r.amount, 0.01, 10_000_000);
      if (!head) throw new Error("Expense head is required");
      return {
        date: cleanDate(r.date),
        head,
        description: cleanStr(r.description, 200),
        amount,
        paymentMode: cleanStr(r.paymentMode, 40) || "Cash",
        remarks: cleanStr(r.remarks, 200),
      };
    }

    case "partyBills": {
      const party = cleanStr(r.party, 100);
      const amount = cleanNum(r.amount, 0.01, 10_000_000);
      if (!party) throw new Error("Party name is required");
      return {
        date: cleanDate(r.date),
        party,
        billNo: cleanStr(r.billNo, 60),
        amount,
        phone: cleanStr(r.phone, 25),
        market: cleanStr(r.market, 100),
        remarks: cleanStr(r.remarks, 200),
      };
    }

    case "partyPayments": {
      const party = cleanStr(r.party, 100);
      const amount = cleanNum(r.amount, 0.01, 10_000_000);
      if (!party) throw new Error("Party name is required");
      return {
        date: cleanDate(r.date),
        party,
        amount,
        paymentMode: cleanStr(r.paymentMode, 40) || "Cash",
        remarks: cleanStr(r.remarks, 200),
      };
    }
  }
}
