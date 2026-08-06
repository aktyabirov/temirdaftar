import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { bucketDebts } from "@/lib/aging";
import type { CurrencyCode } from "@/lib/currency";
import type { CurrencyTotals, DashboardData } from "@/lib/types";

const CURRENCY_ORDER: CurrencyCode[] = ["UZS", "USD", "RUB"];

export async function GET() {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();

  const [debtsRes, debtorsRes] = await Promise.all([
    supabase
      .from("debts_with_balance")
      .select("debtor_id, remaining, debt_date, currency")
      .eq("shop_id", shopId),
    supabase
      .from("debtors")
      .select("*")
      .eq("shop_id", shopId)
      .is("archived_at", null),
  ]);

  if (debtsRes.error || debtorsRes.error) {
    return NextResponse.json({ error: "Failed to load dashboard" }, { status: 500 });
  }

  const debts = debtsRes.data;
  const debtors = debtorsRes.data;

  const debtsByCurrency = new Map<CurrencyCode, typeof debts>();
  for (const debt of debts) {
    const list = debtsByCurrency.get(debt.currency) ?? [];
    list.push(debt);
    debtsByCurrency.set(debt.currency, list);
  }

  const currencies: CurrencyTotals[] = [...debtsByCurrency.entries()].map(
    ([currency, currencyDebts]) => {
      const outstandingByDebtor = new Map<string, number>();
      let totalOutstanding = 0;
      for (const debt of currencyDebts) {
        const remaining = Number(debt.remaining);
        totalOutstanding += remaining;
        outstandingByDebtor.set(
          debt.debtor_id,
          (outstandingByDebtor.get(debt.debtor_id) ?? 0) + remaining
        );
      }

      const aging = bucketDebts(
        currencyDebts.map((d) => ({ remaining: Number(d.remaining), debt_date: d.debt_date }))
      );

      const topDebtors = debtors
        .map((debtor) => ({ ...debtor, outstanding: outstandingByDebtor.get(debtor.id) ?? 0 }))
        .filter((debtor) => debtor.outstanding > 0)
        .sort((a, b) => b.outstanding - a.outstanding)
        .slice(0, 10);

      return { currency, totalOutstanding, aging, topDebtors };
    }
  );

  currencies.sort(
    (a, b) => CURRENCY_ORDER.indexOf(a.currency) - CURRENCY_ORDER.indexOf(b.currency)
  );

  return NextResponse.json({ currencies } satisfies DashboardData);
}
