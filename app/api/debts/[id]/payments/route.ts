import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: debtId } = await params;
  const body = await request.json().catch(() => null);
  const amount = Number(body?.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "amount musbat son bo'lishi kerak" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();

  const { data: debt, error: debtError } = await supabase
    .from("debts_with_balance")
    .select("id, remaining")
    .eq("id", debtId)
    .eq("shop_id", shopId)
    .single();

  if (debtError || !debt) {
    return NextResponse.json({ error: "Qarz topilmadi" }, { status: 404 });
  }

  if (amount > Number(debt.remaining)) {
    return NextResponse.json(
      { error: "To'lov summasi qolgan qarzdan katta bo'lishi mumkin emas" },
      { status: 400 }
    );
  }

  const { data: payment, error } = await supabase
    .from("payments")
    .insert({
      shop_id: shopId,
      debt_id: debtId,
      amount,
      note: body?.note || null,
    })
    .select("*")
    .single();

  if (error || !payment) {
    return NextResponse.json({ error: "To'lovni saqlab bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ payment }, { status: 201 });
}
