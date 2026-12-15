import {
  BarChart3,
  Boxes,
  FileText,
  Home,
  LayoutGrid,
  ReceiptIndianRupee,
  Settings,
  ShoppingBag,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";

export const NAV = [
  { href: "/", label: "Dashboard", short: "Home", icon: Home, mobile: true },
  { href: "/sales", label: "Billing & Sales", short: "Billing", icon: ShoppingBag, mobile: true },
  { href: "/stock", label: "Stock Dashboard", short: "Stock", icon: Boxes, mobile: true },
  { href: "/customers", label: "Customer Mobiles", short: "Clients", icon: UserCheck, mobile: true },
  { href: "/reports", label: "Sales Reports", short: "Reports", icon: FileText },
  { href: "/category-stock", label: "Size-wise Stock", short: "Sizes", icon: LayoutGrid },
  { href: "/expenses", label: "Expenses", short: "Expenses", icon: Wallet },
  { href: "/parties", label: "Parties & Dues", short: "Parties", icon: Users },
  { href: "/insights", label: "Profit Charts", short: "Charts", icon: BarChart3 },
  { href: "/settings", label: "Shop & Settings", short: "Settings", icon: Settings },
] as const;

export const NAV_ICON_RUPEE = ReceiptIndianRupee;
