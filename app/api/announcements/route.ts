import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();

  const [announcementsRes, memberRes] = await Promise.all([
    supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(20),
    supabase
      .from("shop_members")
      .select("last_seen_announcement_at")
      .eq("id", session.memberId)
      .single(),
  ]);

  if (announcementsRes.error) {
    return NextResponse.json({ error: "E'lonlarni yuklab bo'lmadi" }, { status: 500 });
  }

  const lastSeen = memberRes.data?.last_seen_announcement_at;
  const unreadCount = announcementsRes.data.filter(
    (a) => !lastSeen || new Date(a.created_at) > new Date(lastSeen)
  ).length;

  return NextResponse.json({ announcements: announcementsRes.data, unreadCount });
}
