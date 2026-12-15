// Formatting + date helpers (dates are stored as "YYYY-MM-DD" strings).
import type { AppData, ShopProfile } from "./types";

export const DEFAULT_SHOP: ShopProfile = {
  shopName: "Fashion Fire",
  tagline: "Men's Fashion & Lifestyle Store",
  address: "Main Bazaar Road, Tamil Nadu",
  phone: "+91 98765 43210",
  instagram: "@ff39.in",
  logoDataUrl: "",
  footerNote: "Thank you for shopping with Fashion Fire! Exchange within 7 days with bill.",
};

export const SHOP = {
  name: DEFAULT_SHOP.shopName,
  instagram: DEFAULT_SHOP.instagram,
  tagline: DEFAULT_SHOP.tagline,
};

export function getShopProfile(d?: AppData): ShopProfile {
  const p = d?.shopProfile?.[0];
  return {
    ...DEFAULT_SHOP,
    ...(p || {}),
  };
}

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export const money = (n: number | undefined | null) => "₹" + inr.format(Math.round(Number(n) || 0));
export const money2 = (n: number | undefined | null) => "₹" + inr2.format(Number(n) || 0);
export const num = (n: number | undefined | null) => inr.format(Number(n) || 0);

export function todayISO(): string {
  const d = new Date();
  return toISO(d);
}
export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
export function fromISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function monthKey(s: string) {
  return s.slice(0, 7); // YYYY-MM
}
export function currentMonth() {
  return todayISO().slice(0, 7);
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function prettyDate(s: string) {
  if (!s) return "";
  const d = fromISO(s);
  return `${String(d.getDate()).padStart(2, "0")}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;
}
export function dayName(s: string) {
  return DAYS[fromISO(s).getDay()];
}
export function prettyMonth(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]}-${y}`;
}
export function daysInMonth(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}
export function addMonths(ym: string, n: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
/** Financial year (Apr–Mar) start month for a YYYY-MM */
export function fyStart(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return `${m < 4 ? y - 1 : y}-04`;
}
export function fyLabel(ym: string) {
  const s = Number(fyStart(ym).slice(0, 4));
  return `FY ${s}-${String(s + 1).slice(2)}`;
}
