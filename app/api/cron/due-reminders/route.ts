import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { sendTelegramMessage } from "@/lib/telegram-bot";
import { formatCurrency } from "@/lib/currency";

export const runtime = "nodejs";
export const maxDuration = 60;

// "Today" in Tashkent — computed explicitly rather than trusting the
// server's local time, since the cron firing instant can drift a few
// minutes on Vercel's free tier.
function todayInTashkent(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tashkent",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  const d = parts.find((p) => p.type === "day")!.value;
  return `${y}-${m}-${d}`;
}

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  const today = todayInTashkent();

  const { data: debts, error: debtsError } = await supabase
    .from("debts_with_balance")
    .select("id, shop_id, debtor_id, currency, due_date, remaining")
    .not("due_date", "is", null)
    .lte("due_date", today)
    .gt("remaining", 0);

  if (debtsError) {
    return NextResponse.json({ error: debtsError.message }, { status: 500 });
  }

  if (!debts || debts.length === 0) {
    return NextResponse.json({ ok: true, shopsNotified: 0 });
  }

  const debtorIds = [...new Set(debts.map((d) => d.debtor_id))];
  const shopIds = [...new Set(debts.map((d) => d.shop_id))];

  // Archived debtors are hidden from the app's lists, so their debts
  // shouldn't keep generating reminders either — otherwise archiving
  // someone would silently fail to quiet the daily nag about them.
  const [debtorsRes, membersRes] = await Promise.all([
    supabase.from("debtors").select("id, full_name").in("id", debtorIds).is("archived_at", null),
    supabase.from("shop_members").select("shop_id, telegram_user_id").in("shop_id", shopIds),
  ]);

  if (debtorsRes.error || membersRes.error) {
    return NextResponse.json({ error: "Failed to load debtors/members" }, { status: 500 });
  }

  const debtorNameById = new Map(debtorsRes.data.map((d) => [d.id, d.full_name]));

  const debtsByShop = new Map<string, typeof debts>();
  for (const debt of debts) {
    if (!debtorNameById.has(debt.debtor_id)) continue;
    const list = debtsByShop.get(debt.shop_id) ?? [];
    list.push(debt);
    debtsByShop.set(debt.shop_id, list);
  }

  const membersByShop = new Map<string, number[]>();
  for (const member of membersRes.data) {
    const list = membersByShop.get(member.shop_id) ?? [];
    list.push(member.telegram_user_id);
    membersByShop.set(member.shop_id, list);
  }

  const appUrl = process.env.APP_URL;
  const replyMarkup = appUrl
    ? { inline_keyboard: [[{ text: "📒 Ilovani ochish", web_app: { url: appUrl } }]] }
    : undefined;

  let shopsNotified = 0;

  for (const [shopId, shopDebts] of debtsByShop) {
    const overdue = shopDebts.filter((d) => d.due_date! < today);
    const dueToday = shopDebts.filter((d) => d.due_date === today);

    const lines: string[] = ["⏰ Bugungi eslatma:"];

    if (overdue.length > 0) {
      lines.push("", "🔴 Muddati o'tgan:");
      for (const d of overdue) {
        const name = debtorNameById.get(d.debtor_id) ?? "Noma'lum";
        lines.push(`— ${name}: ${formatCurrency(Number(d.remaining), d.currency)}`);
      }
    }

    if (dueToday.length > 0) {
      lines.push("", "🟡 Bugun tugaydi:");
      for (const d of dueToday) {
        const name = debtorNameById.get(d.debtor_id) ?? "Noma'lum";
        lines.push(`— ${name}: ${formatCurrency(Number(d.remaining), d.currency)}`);
      }
    }

    const text = lines.join("\n");
    const memberIds = membersByShop.get(shopId) ?? [];

    await Promise.all(memberIds.map((chatId) => sendTelegramMessage(chatId, text, replyMarkup)));
    shopsNotified += 1;
  }

  return NextResponse.json({ ok: true, shopsNotified, totalDebts: debts.length });
}
