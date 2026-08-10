import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function requireOwner() {
  const session = await getSession();
  if (!session) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const supabase = getSupabaseServerClient();
  const { data: member } = await supabase
    .from("shop_members")
    .select("role")
    .eq("id", session.memberId)
    .single();

  if (!member || member.role !== "owner") {
    return { error: null, session, isOwner: false as const };
  }

  return { error: null, session, isOwner: true as const };
}

export async function GET() {
  const result = await requireOwner();
  if (result.error) return result.error;

  if (!result.isOwner) {
    return NextResponse.json({ isOwner: false });
  }

  const supabase = getSupabaseServerClient();
  const { data: shop } = await supabase
    .from("shops")
    .select("inactivity_notify_enabled, inactivity_notify_email")
    .eq("id", result.session.shopId)
    .single();

  return NextResponse.json({
    isOwner: true,
    enabled: shop?.inactivity_notify_enabled ?? false,
    email: shop?.inactivity_notify_email ?? "",
  });
}

export async function PATCH(request: Request) {
  const result = await requireOwner();
  if (result.error) return result.error;

  // Enforced server-side even though the UI only shows this to owners.
  if (!result.isOwner) {
    return NextResponse.json({ error: "Faqat do'kon egasi o'zgartira oladi" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const enabled = !!body?.enabled;
  const email = typeof body?.email === "string" ? body.email.trim() : "";

  if (enabled && !EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ error: "To'g'ri email manzil kiriting" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  const { error } = await supabase
    .from("shops")
    .update({
      inactivity_notify_enabled: enabled,
      inactivity_notify_email: enabled ? email : null,
    })
    .eq("id", result.session.shopId);

  if (error) {
    return NextResponse.json({ error: "Saqlab bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
