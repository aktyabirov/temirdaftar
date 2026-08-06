import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Client already compresses to well under this via lib/image.ts — this is
// just a hard backstop against unexpected input.
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Fayl talab qilinadi" }, { status: 400 });
  }

  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: "Fayl juda katta" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const path = `${shopId}/${randomUUID()}.jpg`;

  const supabase = getSupabaseServerClient();
  const { error } = await supabase.storage.from("receipts").upload(path, buffer, {
    contentType: "image/jpeg",
    upsert: false,
  });

  if (error) {
    return NextResponse.json({ error: "Faylni yuklab bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ path });
}
