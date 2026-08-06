import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  const { error } = await supabase
    .from("shop_members")
    .update({ last_seen_announcement_at: new Date().toISOString() })
    .eq("id", session.memberId);

  if (error) {
    return NextResponse.json({ error: "Yangilab bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
