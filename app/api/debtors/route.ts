import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { bucketKeyForDebt, isAgingBucketKey } from "@/lib/aging";
import { isCurrencyCode } from "@/lib/currency";
import type { CurrencyAmounts, DebtorWithBalance } from "@/lib/types";

export async function GET(request: Request) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = new URL(request.url).searchParams;
  const bucketParam = searchParams.get("bucket");
  const bucket = bucketParam && isAgingBucketKey(bucketParam) ? bucketParam : null;
  const currencyParam = searchParams.get("currency");
  const currency = currencyParam && isCurrencyCode(currencyParam) ? currencyParam : null;
  const isFiltered = !!bucket || !!currency;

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
    return NextResponse.json({ error: "Failed to load debtors" }, { status: 500 });
  }

  const outstandingByDebtor = new Map<string, CurrencyAmounts>();
  for (const debt of debtsRes.data) {
    // With a bucket and/or currency filter, only sum the portion of each
    // debtor's debt that actually matches, not their total outstanding.
    if (bucket && bucketKeyForDebt(debt) !== bucket) continue;
    if (currency && debt.currency !== currency) continue;

    const amounts = outstandingByDebtor.get(debt.debtor_id) ?? {};
    amounts[debt.currency] = (amounts[debt.currency] ?? 0) + Number(debt.remaining);
    outstandingByDebtor.set(debt.debtor_id, amounts);
  }

  const debtors: DebtorWithBalance[] = debtorsRes.data
    .map((debtor) => ({ ...debtor, outstanding: outstandingByDebtor.get(debtor.id) ?? {} }))
    .filter((debtor) => !isFiltered || Object.values(debtor.outstanding).some((v) => (v ?? 0) > 0))
    // so'm is the overwhelmingly common case, so it's the primary sort key;
    // any USD/RUB amounts are shown alongside without affecting rank, since
    // there's no meaningful way to compare debt across currencies without a
    // conversion rate we've deliberately chosen not to depend on.
    .sort((a, b) => (b.outstanding.UZS ?? 0) - (a.outstanding.UZS ?? 0));

  return NextResponse.json({ debtors });
}

export async function POST(request: Request) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const fullName: string | undefined = body?.full_name?.trim();

  if (!fullName) {
    return NextResponse.json({ error: "full_name talab qilinadi" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();

  const { data: debtor, error } = await supabase
    .from("debtors")
    .insert({
      shop_id: shopId,
      full_name: fullName,
      phone: body?.phone || null,
      notes: body?.notes || null,
    })
    .select("*")
    .single();

  if (error || !debtor) {
    return NextResponse.json({ error: "Qarzdorni yaratib bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ debtor }, { status: 201 });
}
