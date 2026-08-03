import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = getSupabaseServerClient();

  const [debtorRes, debtsRes] = await Promise.all([
    supabase.from("debtors").select("*").eq("id", id).eq("shop_id", shopId).single(),
    supabase
      .from("debts_with_balance")
      .select("*")
      .eq("debtor_id", id)
      .eq("shop_id", shopId)
      .order("debt_date", { ascending: false }),
  ]);

  if (debtorRes.error || !debtorRes.data) {
    return NextResponse.json({ error: "Qarzdor topilmadi" }, { status: 404 });
  }

  if (debtsRes.error) {
    return NextResponse.json({ error: "Failed to load debts" }, { status: 500 });
  }

  return NextResponse.json({ debtor: debtorRes.data, debts: debtsRes.data });
}
