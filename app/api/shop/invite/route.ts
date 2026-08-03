import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getBotUsername } from "@/lib/telegram-bot";

export const runtime = "nodejs";

export async function GET() {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();

  const { data: existing } = await supabase
    .from("shop_invites")
    .select("token")
    .eq("shop_id", shopId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let token = existing?.token;

  if (!token) {
    token = randomBytes(12).toString("hex");
    const { error } = await supabase.from("shop_invites").insert({ shop_id: shopId, token });
    if (error) {
      return NextResponse.json({ error: "Taklif havolasini yaratib bo'lmadi" }, { status: 500 });
    }
  }

  const botUsername = await getBotUsername().catch(() => null);
  if (!botUsername) {
    return NextResponse.json({ error: "Bot ma'lumotini olib bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ link: `https://t.me/${botUsername}?start=inv_${token}` });
}
