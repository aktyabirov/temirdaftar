import { daysSince } from "@/lib/date";
import type { AgingBuckets } from "@/lib/types";

export type AgingBucketKey = keyof AgingBuckets;

// Status palette: aging buckets read as increasing risk, so the four buckets
// map directly onto good/warning/serious/critical rather than an arbitrary
// categorical order. Shared between the dashboard chart and the debtors
// list's bucket filter so both stay in sync.
export const AGING_BUCKET_META: { key: AgingBucketKey; label: string; color: string }[] = [
  { key: "b0_30", label: "0–30 kun", color: "#0ca30c" },
  { key: "b31_60", label: "31–60 kun", color: "#fab219" },
  { key: "b61_90", label: "61–90 kun", color: "#ec835a" },
  { key: "b90_plus", label: "90+ kun", color: "#d03b3b" },
];

export function isAgingBucketKey(value: string): value is AgingBucketKey {
  return AGING_BUCKET_META.some((bucket) => bucket.key === value);
}

export function bucketKeyForDebt(debt: { remaining: number; debt_date: string }): AgingBucketKey | null {
  if (debt.remaining <= 0) return null;

  const age = daysSince(debt.debt_date);
  if (age <= 30) return "b0_30";
  if (age <= 60) return "b31_60";
  if (age <= 90) return "b61_90";
  return "b90_plus";
}

export function bucketDebts(debts: { remaining: number; debt_date: string }[]): AgingBuckets {
  const buckets: AgingBuckets = { b0_30: 0, b31_60: 0, b61_90: 0, b90_plus: 0 };

  for (const debt of debts) {
    const key = bucketKeyForDebt(debt);
    if (key) buckets[key] += debt.remaining;
  }

  return buckets;
}
