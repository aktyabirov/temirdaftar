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
  description: string | null;
  debt_date: string;
  due_date: string | null;
  created_at: string;
};

export type DebtWithBalance = Debt & {
  remaining: number;
  is_settled: boolean;
};

export type Payment = {
  id: string;
  shop_id: string;
  debt_id: string;
  amount: number;
  paid_at: string;
  note: string | null;
};

export type DebtorWithBalance = Debtor & {
  outstanding: number;
};

export type AgingBuckets = {
  b0_30: number;
  b31_60: number;
  b61_90: number;
  b90_plus: number;
};

export type DashboardData = {
  totalOutstanding: number;
  aging: AgingBuckets;
  topDebtors: DebtorWithBalance[];
};
