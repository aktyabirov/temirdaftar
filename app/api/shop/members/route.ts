import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();

  const { data: members, error } = await supabase
    .from("shop_members")
    .select("*")
    .eq("shop_id", shopId)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "Jamoani yuklab bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ members });
}
