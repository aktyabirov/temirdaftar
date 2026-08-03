import { NextResponse } from "next/server";
import { sendTelegramMessage } from "@/lib/telegram-bot";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const WELCOME_TEXT =
  "Assalomu alaykum! 👋\n\n" +
  "TemirDaftar — do'koningiz uchun raqamli qarz daftari. Mijozlaringiz nima sotib olganini, qachon qarz qilganini yozib boring va to'lovlarni oson kuzating.\n\n" +
  "Boshlash uchun pastdagi tugmani bosing 👇";

const JOINED_TEXT =
  "Siz do'kon jamoasiga qo'shildingiz! ✅\n\n" +
  "Endi siz ham qarzlarni yozib borishingiz va to'lovlarni kuzatishingiz mumkin.\n\n" +
  "Boshlash uchun pastdagi tugmani bosing 👇";

async function joinShopViaInvite(inviteToken: string, telegramUser: {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
}): Promise<boolean> {
  const supabase = getSupabaseServerClient();

  const { data: existingMembership } = await supabase
    .from("shop_members")
    .select("id")
    .eq("telegram_user_id", telegramUser.id)
    .maybeSingle();

  // Already belongs somewhere (their own shop or another invite) — don't
  // move them, an invite link only matters for brand-new Telegram users.
  if (existingMembership) return false;

  const { data: invite } = await supabase
    .from("shop_invites")
    .select("shop_id")
    .eq("token", inviteToken)
    .is("revoked_at", null)
    .maybeSingle();

  if (!invite) return false;

  const { error } = await supabase.from("shop_members").insert({
    shop_id: invite.shop_id,
    telegram_user_id: telegramUser.id,
    telegram_username: telegramUser.username ?? null,
    first_name: telegramUser.first_name ?? null,
    last_name: telegramUser.last_name ?? null,
    role: "staff",
  });

  return !error;
}

export async function POST(request: Request) {
  const secret = request.headers.get("x-telegram-bot-api-secret-token");
  if (secret !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const update = await request.json().catch(() => null);
  const message = update?.message;
  const chatId: number | undefined = message?.chat?.id;
  const fromId: number | undefined = message?.from?.id;
  const text: string | undefined = message?.text;

  if (chatId && fromId && typeof text === "string" && text.startsWith("/start")) {
    const payload = text.slice("/start".length).trim();
    const inviteToken = payload.startsWith("inv_") ? payload.slice(4) : null;

    let joined = false;
    if (inviteToken) {
      joined = await joinShopViaInvite(inviteToken, {
        id: fromId,
        username: message.from.username,
        first_name: message.from.first_name,
        last_name: message.from.last_name,
      });
    }

    const appUrl = process.env.APP_URL;
    if (appUrl) {
      await sendTelegramMessage(chatId, joined ? JOINED_TEXT : WELCOME_TEXT, {
        inline_keyboard: [[{ text: "📒 Ilovani ochish", web_app: { url: appUrl } }]],
      });
    } else {
      console.error("[telegram] Missing APP_URL env var, cannot send web_app button");
    }
  }

  return NextResponse.json({ ok: true });
}
