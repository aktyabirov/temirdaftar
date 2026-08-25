"use client";

import { useState } from "react";
import Link from "next/link";
import { Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { CurrencySummary } from "@/components/dashboard/currency-summary";
import { ConvertedTotalCard } from "@/components/dashboard/converted-total-card";
import { TotalDebtCard } from "@/components/dashboard/total-debt-card";
import { AgingChart } from "@/components/dashboard/aging-chart";
import { TopDebtorsList } from "@/components/dashboard/top-debtors-list";
import { AddDebtSheet } from "@/components/debts/add-debt-sheet";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { useApi } from "@/lib/use-api";
import type { CurrencyTotals, DashboardData } from "@/lib/types";

const EMPTY_CURRENCY_TOTALS: CurrencyTotals = {
  currency: "UZS",
  totalOutstanding: 0,
  aging: { b0_30: 0, b31_60: 0, b61_90: 0, b90_plus: 0 },
  topDebtors: [],
};

export default function DashboardPage() {
  const { data, loading, error, reload } = useApi<DashboardData>("/api/dashboard");
  const [addDebtOpen, setAddDebtOpen] = useState(false);

  // A brand-new shop has no debts in any currency yet — show an empty UZS
  // section rather than a blank page.
  const currencies = data?.currencies.length ? data.currencies : [EMPTY_CURRENCY_TOTALS];

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-4 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Temir Daftar</h1>
        <div className="flex items-center gap-2">
          <NotificationBell />
          <Link href="/team">
            <Button variant="outline" size="icon-sm" aria-label="Jamoa">
              <Users />
            </Button>
          </Link>
        </div>
      </div>

      {loading && (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {data && <ConvertedTotalCard currencies={currencies} />}

      {data && <CurrencySummary currencies={currencies} />}

      {data &&
        currencies.map((entry) => (
          <div
            key={entry.currency}
            id={`currency-${entry.currency}`}
            className="flex scroll-mt-4 flex-col gap-4"
          >
            <TotalDebtCard total={entry.totalOutstanding} currency={entry.currency} />
            <AgingChart aging={entry.aging} currency={entry.currency} />
            <TopDebtorsList debtors={entry.topDebtors} currency={entry.currency} />
          </div>
        ))}

      <Button
        className="fixed bottom-6 right-6 h-12 w-12 rounded-full shadow-lg"
        size="icon-lg"
        onClick={() => setAddDebtOpen(true)}
      >
        +
      </Button>

      <AddDebtSheet open={addDebtOpen} onOpenChange={setAddDebtOpen} onCreated={reload} />
    </main>
  );
}
