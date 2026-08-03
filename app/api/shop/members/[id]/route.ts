import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = getSupabaseServerClient();

  const { data: member } = await supabase
    .from("shop_members")
    .select("id, role")
    .eq("id", id)
    .eq("shop_id", shopId)
    .single();

  if (!member) {
    return NextResponse.json({ error: "A'zo topilmadi" }, { status: 404 });
  }

  if (member.role === "owner") {
    return NextResponse.json({ error: "Do'kon egasini o'chirib bo'lmaydi" }, { status: 400 });
  }

  const { error } = await supabase.from("shop_members").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: "A'zoni o'chirib bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
