import { daysSince } from "@/lib/date";
import type { AgingBuckets } from "@/lib/types";

export function bucketDebts(debts: { remaining: number; debt_date: string }[]): AgingBuckets {
  const buckets: AgingBuckets = { b0_30: 0, b31_60: 0, b61_90: 0, b90_plus: 0 };

  for (const debt of debts) {
    if (debt.remaining <= 0) continue;

    const age = daysSince(debt.debt_date);
    if (age <= 30) buckets.b0_30 += debt.remaining;
    else if (age <= 60) buckets.b31_60 += debt.remaining;
    else if (age <= 90) buckets.b61_90 += debt.remaining;
    else buckets.b90_plus += debt.remaining;
  }

  return buckets;
}
