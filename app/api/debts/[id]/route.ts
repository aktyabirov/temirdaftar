import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { isCurrencyCode } from "@/lib/currency";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const amount = Number(body?.amount);
  const currency = typeof body?.currency === "string" && isCurrencyCode(body.currency)
    ? body.currency
    : "UZS";

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "amount musbat son bo'lishi kerak" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();

  const { data: debt, error } = await supabase
    .from("debts")
    .update({
      amount,
      currency,
      description: body?.description || null,
      debt_date: body?.debt_date || undefined,
      due_date: body?.due_date || null,
      receipt_path: body?.receipt_path || null,
    })
    .eq("id", id)
    .eq("shop_id", shopId)
    .select("*")
    .single();

  if (error || !debt) {
    return NextResponse.json({ error: "Qarzni yangilab bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ debt });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = getSupabaseServerClient();

  // Hard delete — this is a data-entry correction ("I entered this wrong"),
  // not something you'd want lingering around; payments on this debt cascade
  // away with it, which is correct for fully undoing a mistaken entry.
  const { error } = await supabase.from("debts").delete().eq("id", id).eq("shop_id", shopId);

  if (error) {
    return NextResponse.json({ error: "Qarzni o'chirib bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
