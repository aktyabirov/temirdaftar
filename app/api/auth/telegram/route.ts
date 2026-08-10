import { NextResponse } from "next/server";
import { verifyTelegramInitData, type TelegramUser } from "@/lib/telegram-auth";
import { setSessionCookie } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const initData: string | undefined = body?.initData;

  let telegramUser: TelegramUser;

  if (process.env.NODE_ENV === "development" && !initData) {
    console.warn(
      "[dev-only] Bypassing Telegram initData verification — NODE_ENV=development and no initData provided."
    );
    telegramUser = { id: 999999, first_name: "Test", username: "test_shop" };
  } else {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
    }
    const result = verifyTelegramInitData(initData ?? "", botToken);
    if (!result.ok) {
      return NextResponse.json({ error: result.reason }, { status: 401 });
    }
    telegramUser = result.user;
  }

  const supabase = getSupabaseServerClient();

  const { data: membership } = await supabase
    .from("shop_members")
    .select("id, shop_id")
    .eq("telegram_user_id", telegramUser.id)
    .maybeSingle();

  let shopId: string;
  let memberId: string;

  if (membership) {
    shopId = membership.shop_id;
    memberId = membership.id;
    // Keep the member's display info current in case they changed their
    // Telegram username/name since last opening the app, and record this as
    // their most recent activity (used for the inactivity-notify feature).
    await supabase
      .from("shop_members")
      .update({
        telegram_username: telegramUser.username ?? null,
        first_name: telegramUser.first_name ?? null,
        last_name: telegramUser.last_name ?? null,
        last_active_at: new Date().toISOString(),
      })
      .eq("telegram_user_id", telegramUser.id);
  } else {
    // No membership anywhere yet (never joined via an invite link either) —
    // this Telegram user becomes the owner of a brand-new shop.
    const { data: shop, error: shopError } = await supabase
      .from("shops")
      .insert({})
      .select("id")
      .single();

    if (shopError || !shop) {
      return NextResponse.json({ error: "Failed to create shop" }, { status: 500 });
    }

    const { data: member, error: memberError } = await supabase
      .from("shop_members")
      .insert({
        shop_id: shop.id,
        telegram_user_id: telegramUser.id,
        telegram_username: telegramUser.username ?? null,
        first_name: telegramUser.first_name ?? null,
        last_name: telegramUser.last_name ?? null,
        role: "owner",
        last_active_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (memberError || !member) {
      return NextResponse.json({ error: "Failed to create shop membership" }, { status: 500 });
    }

    shopId = shop.id;
    memberId = member.id;
  }

  await setSessionCookie(shopId, memberId);

  return NextResponse.json({ ok: true });
}
