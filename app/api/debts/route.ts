import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { isCurrencyCode } from "@/lib/currency";

export async function POST(request: Request) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const debtorId: string | undefined = body?.debtor_id;
  const amount = Number(body?.amount);
  const currency = typeof body?.currency === "string" && isCurrencyCode(body.currency)
    ? body.currency
    : "UZS";

  if (!debtorId || !Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "debtor_id va amount (musbat son) talab qilinadi" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();

  const { data: debtor, error: debtorError } = await supabase
    .from("debtors")
    .select("id")
    .eq("id", debtorId)
    .eq("shop_id", shopId)
    .single();

  if (debtorError || !debtor) {
    return NextResponse.json({ error: "Qarzdor topilmadi" }, { status: 404 });
  }

  const { data: debt, error } = await supabase
    .from("debts")
    .insert({
      shop_id: shopId,
      debtor_id: debtorId,
      amount,
      currency,
      description: body?.description || null,
      debt_date: body?.debt_date || undefined,
      due_date: body?.due_date || null,
      receipt_path: body?.receipt_path || null,
    })
    .select("*")
    .single();

  if (error || !debt) {
    return NextResponse.json({ error: "Qarzni yaratib bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ debt }, { status: 201 });
}
