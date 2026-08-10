import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { sendTelegramDocument } from "@/lib/telegram-bot";

export const runtime = "nodejs";
export const maxDuration = 60;

// Dependency order matters: a row can only be inserted after the rows it
// references via foreign key already exist.
const TABLES_IN_ORDER = [
  "shops",
  "shop_members",
  "shop_invites",
  "debtors",
  "debts",
  "payments",
  "announcements",
] as const;

function sqlLiteral(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

function tableToInserts(table: string, rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return `-- ${table}: no rows\n`;

  const columns = Object.keys(rows[0]);
  const lines = rows.map((row) => {
    const values = columns.map((c) => sqlLiteral(row[c])).join(", ");
    return `insert into ${table} (${columns.map((c) => `"${c}"`).join(", ")}) values (${values});`;
  });

  return `-- ${table} (${rows.length} rows)\n${lines.join("\n")}\n`;
}

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const chatId = process.env.BACKUP_TELEGRAM_CHAT_ID;
  if (!chatId) {
    return NextResponse.json({ error: "Missing BACKUP_TELEGRAM_CHAT_ID" }, { status: 500 });
  }

  const supabase = getSupabaseServerClient();
  let sql =
    `-- TemirDaftar backup — ${new Date().toISOString()}\n` +
    `-- Restore: run supabase/migrations/*.sql (0001 through the latest) against a\n` +
    `-- fresh Supabase project first, then run this file.\n` +
    `-- Note: this covers database tables only, not receipt photos in Storage.\n\n`;

  for (const table of TABLES_IN_ORDER) {
    // Dynamic table iteration for a generic backup — intentionally untyped
    // against the Database generic, which only models specific literal
    // table names one at a time.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = (await (supabase.from(table as any).select("*") as unknown as Promise<{
      data: Record<string, unknown>[] | null;
      error: { message: string } | null;
    }>));

    if (error) {
      return NextResponse.json({ error: `Failed to read ${table}: ${error.message}` }, { status: 500 });
    }

    sql += tableToInserts(table, data ?? []);
    sql += "\n";
  }

  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `temirdaftar-backup-${dateStr}.sql`;

  try {
    await sendTelegramDocument(Number(chatId), filename, sql, `TemirDaftar zaxira nusxasi — ${dateStr}`);
  } catch {
    return NextResponse.json({ error: "Failed to send backup via Telegram" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, tables: TABLES_IN_ORDER.length });
}
