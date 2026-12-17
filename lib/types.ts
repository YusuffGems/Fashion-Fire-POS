// Shared data types for Fashion Fire POS

export type Collection =
  | "categories"
  | "lists"
  | "stock"
  | "sales"
  | "customers"
  | "expenses"
  | "partyBills"
  | "partyPayments"
  | "shopProfile";

export const COLLECTIONS: Collection[] = [
  "categories",
  "lists",
  "stock",
  "sales",
  "customers",
  "expenses",
  "partyBills",
  "partyPayments",
  "shopProfile",
];

/** Every stored row has a numeric id assigned by the database. */
export type WithId<T> = T & { id: number };

export interface Category {
  name: string;
  sort: number;
  sizes: string[];
  products: string[];
  /** Shirts etc. — track Half / Full sleeve separately */
  sleeveSplit: boolean;
}

export interface ListDoc {
  name: "sleeve" | "payment" | "expense";
  items: string[];
}

export interface StockItem {
  date: string; // YYYY-MM-DD
  category: string;
  product: string;
  size: string;
  sleeve: string;
  colour: string;
  qty: number;
  purchasePrice: number;
  mrp?: number;
  salePrice: number;
  remarks: string;
}

export interface Sale {
  date: string;
  billNo: number;
  customer: string;
  customerPhone?: string;
  category: string;
  product: string;
  size: string;
  sleeve: string;
  qty: number;
  /** Original tag MRP per piece */
  mrpPrice?: number;
  /** Agreed selling rate per piece before bill-level round-off/bargain */
  basePrice?: number;
  /** Final effective selling price per piece after round-off/bargain */
  price: number;
  paymentMode: string; // Cash, GPay, Card, UPI, Credit, etc.
  /** purchase cost per piece, saved at the time of sale */
  costPerPc?: number;
  remarks: string;
}

export interface Customer {
  name: string;
  phone: string;
  notes?: string;
  createdAt?: string;
}

export interface ShopProfile {
  shopName: string;
  tagline: string;
  address: string;
  phone: string;
  instagram: string;
  logoDataUrl?: string;
  footerNote?: string;
}

export interface Expense {
  date: string;
  head: string;
  description: string;
  amount: number;
  paymentMode: string;
  remarks: string;
}

export interface PartyBill {
  date: string;
  party: string;
  billNo: string;
  amount: number;
  phone: string;
  market: string;
  remarks: string;
}

export interface PartyPayment {
  date: string;
  party: string;
  amount: number;
  paymentMode: string;
  remarks: string;
}

export interface AppData {
  categories: WithId<Category>[];
  lists: WithId<ListDoc>[];
  stock: WithId<StockItem>[];
  sales: WithId<Sale>[];
  customers: WithId<Customer>[];
  expenses: WithId<Expense>[];
  partyBills: WithId<PartyBill>[];
  partyPayments: WithId<PartyPayment>[];
  shopProfile: WithId<ShopProfile>[];
  storage: "firebase" | "local" | "none";
}