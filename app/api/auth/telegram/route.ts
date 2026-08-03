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

  const { data: shop, error } = await supabase
    .from("shops")
    .upsert(
      {
        telegram_user_id: telegramUser.id,
        telegram_username: telegramUser.username ?? null,
        first_name: telegramUser.first_name ?? null,
        last_name: telegramUser.last_name ?? null,
      },
      { onConflict: "telegram_user_id" }
    )
    .select("id")
    .single();

  if (error || !shop) {
    return NextResponse.json({ error: "Failed to create/find shop" }, { status: 500 });
  }

  await setSessionCookie(shop.id);

  return NextResponse.json({ ok: true });
}
