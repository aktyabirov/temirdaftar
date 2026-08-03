import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { bucketKeyForDebt, isAgingBucketKey } from "@/lib/aging";
import type { DebtorWithBalance } from "@/lib/types";

export async function GET(request: Request) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bucketParam = new URL(request.url).searchParams.get("bucket");
  const bucket = bucketParam && isAgingBucketKey(bucketParam) ? bucketParam : null;

  const supabase = getSupabaseServerClient();

  const [debtsRes, debtorsRes] = await Promise.all([
    supabase
      .from("debts_with_balance")
      .select("debtor_id, remaining, debt_date")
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

  const outstandingByDebtor = new Map<string, number>();
  for (const debt of debtsRes.data) {
    // With a bucket filter, only sum the portion of each debtor's debt that
    // actually falls in that aging bucket, not their total outstanding.
    if (bucket && bucketKeyForDebt(debt) !== bucket) continue;

    outstandingByDebtor.set(
      debt.debtor_id,
      (outstandingByDebtor.get(debt.debtor_id) ?? 0) + Number(debt.remaining)
    );
  }

  const debtors: DebtorWithBalance[] = debtorsRes.data
    .map((debtor) => ({ ...debtor, outstanding: outstandingByDebtor.get(debtor.id) ?? 0 }))
    .filter((debtor) => !bucket || debtor.outstanding > 0)
    .sort((a, b) => b.outstanding - a.outstanding);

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
