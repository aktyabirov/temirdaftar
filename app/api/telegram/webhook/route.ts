import { NextResponse } from "next/server";
import { sendTelegramMessage } from "@/lib/telegram-bot";

export const runtime = "nodejs";

const WELCOME_TEXT =
  "Assalomu alaykum! 👋\n\n" +
  "TemirDaftar — do'koningiz uchun raqamli qarz daftari. Mijozlaringiz nima sotib olganini, qachon qarz qilganini yozib boring va to'lovlarni oson kuzating.\n\n" +
  "Boshlash uchun pastdagi tugmani bosing 👇";

export async function POST(request: Request) {
  const secret = request.headers.get("x-telegram-bot-api-secret-token");
  if (secret !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const update = await request.json().catch(() => null);
  const message = update?.message;
  const chatId: number | undefined = message?.chat?.id;
  const text: string | undefined = message?.text;

  if (chatId && typeof text === "string" && text.startsWith("/start")) {
    const appUrl = process.env.APP_URL;
    if (appUrl) {
      await sendTelegramMessage(chatId, WELCOME_TEXT, {
        inline_keyboard: [[{ text: "📒 Ilovani ochish", web_app: { url: appUrl } }]],
      });
    } else {
      console.error("[telegram] Missing APP_URL env var, cannot send web_app button");
    }
  }

  return NextResponse.json({ ok: true });
}
