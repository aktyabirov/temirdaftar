import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();

  const { error } = await supabase
    .from("shop_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("shop_id", shopId)
    .is("revoked_at", null);

  if (error) {
    return NextResponse.json({ error: "Havolani bekor qilib bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
