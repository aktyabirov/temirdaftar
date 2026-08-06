import type { CurrencyCode } from "@/lib/currency";

export type Shop = {
  id: string;
  display_name: string | null;
  created_at: string;
};

export type ShopMember = {
  id: string;
  shop_id: string;
  telegram_user_id: number;
  telegram_username: string | null;
  first_name: string | null;
  last_name: string | null;
  role: "owner" | "staff";
  created_at: string;
};

export type Debtor = {
  id: string;
  shop_id: string;
  full_name: string;
  phone: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

export type Debt = {
  id: string;
  shop_id: string;
  debtor_id: string;
  amount: number;
  currency: CurrencyCode;
  description: string | null;
  debt_date: string;
  due_date: string | null;
  receipt_path: string | null;
  created_at: string;
};

export type DebtWithBalance = Debt & {
  remaining: number;
  is_settled: boolean;
  // Ephemeral signed URL, generated fresh on each fetch — only present when
  // the API route attaches it (i.e. the debt has a receipt_path).
  receipt_url?: string | null;
};

export type Payment = {
  id: string;
  shop_id: string;
  debt_id: string;
  amount: number;
  paid_at: string;
  note: string | null;
};

// A debtor can owe in more than one currency, so their outstanding balance
// is a map rather than a single number.
export type CurrencyAmounts = Partial<Record<CurrencyCode, number>>;

export type DebtorWithBalance = Debtor & {
  outstanding: CurrencyAmounts;
};

export type AgingBuckets = {
  b0_30: number;
  b31_60: number;
  b61_90: number;
  b90_plus: number;
};

export type CurrencyTotals = {
  currency: CurrencyCode;
  totalOutstanding: number;
  aging: AgingBuckets;
  topDebtors: (Debtor & { outstanding: number })[];
};

export type DashboardData = {
  // Only currencies with any outstanding debt — a shop that's never used
  // USD/RUB just gets one entry, so the dashboard looks unchanged for them.
  currencies: CurrencyTotals[];
};

export type Announcement = {
  id: string;
  title: string;
  body: string;
  created_at: string;
};
