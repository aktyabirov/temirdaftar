"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { DebtListItem } from "@/components/debts/debt-list-item";
import { AddDebtSheet } from "@/components/debts/add-debt-sheet";
import { RecordPaymentSheet } from "@/components/debts/record-payment-sheet";
import { useApi } from "@/lib/use-api";
import { formatCurrency, type CurrencyCode } from "@/lib/currency";
import type { Debtor, DebtWithBalance } from "@/lib/types";

export default function DebtorDetailPage() {
  const params = useParams<{ debtorId: string }>();
  const debtorId = params.debtorId;

  const { data, loading, error, reload } = useApi<{ debtor: Debtor; debts: DebtWithBalance[] }>(
    debtorId ? `/api/debtors/${debtorId}` : ""
  );

  const [addDebtOpen, setAddDebtOpen] = useState(false);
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

          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => setAddDebtOpen(true)}>
              + Yangi qarz
            </Button>
          </div>

          {data.debts.length === 0 ? (
            <p className="text-sm text-muted-foreground">Hozircha qarzlar yo&apos;q</p>
          ) : (
            <ul className="rounded-md border">
              {data.debts.map((debt) => (
                <DebtListItem key={debt.id} debt={debt} onPay={setPayingDebtId} />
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
      />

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
