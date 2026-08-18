"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { DebtListItem } from "@/components/debts/debt-list-item";
import { AddDebtSheet } from "@/components/debts/add-debt-sheet";
import { RecordPaymentSheet } from "@/components/debts/record-payment-sheet";
import { AddDebtorSheet } from "@/components/debtors/add-debtor-sheet";
import { useApi } from "@/lib/use-api";
import { confirmAction } from "@/lib/telegram";
import { formatCurrency, type CurrencyCode } from "@/lib/currency";
import type { Debtor, DebtWithBalance } from "@/lib/types";

export default function DebtorDetailPage() {
  const params = useParams<{ debtorId: string }>();
  const debtorId = params.debtorId;
  const router = useRouter();

  const { data, loading, error, reload } = useApi<{ debtor: Debtor; debts: DebtWithBalance[] }>(
    debtorId ? `/api/debtors/${debtorId}` : ""
  );

  const [addDebtOpen, setAddDebtOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtWithBalance | null>(null);
  const [editDebtorOpen, setEditDebtorOpen] = useState(false);
  const [payingDebtId, setPayingDebtId] = useState<string | null>(null);

  const payingDebt = data?.debts.find((d) => d.id === payingDebtId) ?? null;

  const totalsByCurrency = (data?.debts ?? []).reduce<Partial<Record<CurrencyCode, number>>>(
    (totals, debt) => {
      totals[debt.currency] = (totals[debt.currency] ?? 0) + debt.remaining;
      return totals;
    },
    {}
  );
  const currencyTotals = (Object.entries(totalsByCurrency) as [CurrencyCode, number][]).filter(
    ([, v]) => v > 0
  );

  const handleAddDebt = () => {
    setEditingDebt(null);
    setAddDebtOpen(true);
  };

  const handleEditDebt = (debt: DebtWithBalance) => {
    setEditingDebt(debt);
    setAddDebtOpen(true);
  };

  const handleDeleteDebt = async (debt: DebtWithBalance) => {
    const confirmed = await confirmAction("Bu qarzni butunlay o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.");
    if (!confirmed) return;

    await fetch(`/api/debts/${debt.id}`, { method: "DELETE", credentials: "include" });
    reload();
  };

  const handleDeleteDebtor = async () => {
    if (!data) return;
    const confirmed = await confirmAction(
      `${data.debtor.full_name}ni o'chirmoqchimisiz? Uning qarzlari tarixi saqlanadi, lekin ro'yxatlarda ko'rinmaydi.`
    );
    if (!confirmed) return;

    await fetch(`/api/debtors/${debtorId}`, { method: "DELETE", credentials: "include" });
    router.push("/debtors");
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-4 pb-24">
      {loading && (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {data && (
        <>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-lg font-semibold">{data.debtor.full_name}</h1>
              {data.debtor.phone && (
                <p className="text-sm text-muted-foreground">{data.debtor.phone}</p>
              )}
              {currencyTotals.length === 0 ? (
                <p className="mt-1 text-2xl font-semibold tabular-nums">{formatCurrency(0, "UZS")}</p>
              ) : (
                <div className="mt-1 flex flex-col gap-0.5">
                  {currencyTotals.map(([code, value]) => (
                    <p key={code} className="text-2xl font-semibold tabular-nums">
                      {formatCurrency(value, code)}
                    </p>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Tahrirlash"
                onClick={() => setEditDebtorOpen(true)}
              >
                <Pencil />
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label="O'chirish" onClick={handleDeleteDebtor}>
                <Trash2 />
              </Button>
            </div>
          </div>

          <div className="flex gap-2">
            <Button className="flex-1" onClick={handleAddDebt}>
              + Yangi qarz
            </Button>
          </div>

          {data.debts.length === 0 ? (
            <p className="text-sm text-muted-foreground">Hozircha qarzlar yo&apos;q</p>
          ) : (
            <ul className="rounded-md border">
              {data.debts.map((debt) => (
                <DebtListItem
                  key={debt.id}
                  debt={debt}
                  onPay={setPayingDebtId}
                  onEdit={handleEditDebt}
                  onDelete={handleDeleteDebt}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <AddDebtSheet
        open={addDebtOpen}
        onOpenChange={setAddDebtOpen}
        onCreated={reload}
        debtorId={debtorId}
        debtorName={data?.debtor.full_name}
        editingDebt={editingDebt}
      />

      {data && (
        <AddDebtorSheet
          open={editDebtorOpen}
          onOpenChange={setEditDebtorOpen}
          onCreated={reload}
          editingDebtor={data.debtor}
        />
      )}

      <RecordPaymentSheet
        open={!!payingDebtId}
        onOpenChange={(open) => !open && setPayingDebtId(null)}
        onRecorded={reload}
        debtId={payingDebtId}
        remaining={payingDebt?.remaining ?? 0}
        currency={payingDebt?.currency ?? "UZS"}
      />
    </main>
  );
}
