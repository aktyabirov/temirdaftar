import { NextResponse } from "next/server";
import { getShopId } from "@/lib/session";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { DebtWithBalance } from "@/lib/types";

const RECEIPT_URL_TTL_SECONDS = 3600;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = getSupabaseServerClient();

  const [debtorRes, debtsRes] = await Promise.all([
    supabase.from("debtors").select("*").eq("id", id).eq("shop_id", shopId).single(),
    supabase
      .from("debts_with_balance")
      .select("*")
      .eq("debtor_id", id)
      .eq("shop_id", shopId)
      .order("debt_date", { ascending: false }),
  ]);

  if (debtorRes.error || !debtorRes.data) {
    return NextResponse.json({ error: "Qarzdor topilmadi" }, { status: 404 });
  }

  if (debtsRes.error) {
    return NextResponse.json({ error: "Failed to load debts" }, { status: 500 });
  }

  // Bucket is private — a signed URL is generated fresh per request rather
  // than storing a public link, so nothing leaks if a response is cached.
  const debts: DebtWithBalance[] = await Promise.all(
    debtsRes.data.map(async (debt) => {
      if (!debt.receipt_path) return debt;

      const { data: signed } = await supabase.storage
        .from("receipts")
        .createSignedUrl(debt.receipt_path, RECEIPT_URL_TTL_SECONDS);

      return { ...debt, receipt_url: signed?.signedUrl ?? null };
    })
  );

  return NextResponse.json({ debtor: debtorRes.data, debts });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const fullName: string | undefined = body?.full_name?.trim();

  if (!fullName) {
    return NextResponse.json({ error: "full_name talab qilinadi" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();

  const { data: debtor, error } = await supabase
    .from("debtors")
    .update({
      full_name: fullName,
      phone: body?.phone || null,
      notes: body?.notes || null,
    })
    .eq("id", id)
    .eq("shop_id", shopId)
    .select("*")
    .single();

  if (error || !debtor) {
    return NextResponse.json({ error: "Qarzdorni yangilab bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ debtor });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const shopId = await getShopId();
  if (!shopId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = getSupabaseServerClient();

  // Soft delete: keeps their debt/payment history intact (and the invariant
  // that a debt's debtor_id always resolves to something), just hides them
  // from every list, which already filters on archived_at is null.
  const { error } = await supabase
    .from("debtors")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", id)
    .eq("shop_id", shopId);

  if (error) {
    return NextResponse.json({ error: "Qarzdorni o'chirib bo'lmadi" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
