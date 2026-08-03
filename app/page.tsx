"use client";

import { useState } from "react";
import Link from "next/link";
import { Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { TotalDebtCard } from "@/components/dashboard/total-debt-card";
import { AgingChart } from "@/components/dashboard/aging-chart";
import { TopDebtorsList } from "@/components/dashboard/top-debtors-list";
import { AddDebtSheet } from "@/components/debts/add-debt-sheet";
import { useApi } from "@/lib/use-api";
import type { DashboardData } from "@/lib/types";

export default function DashboardPage() {
  const { data, loading, error, reload } = useApi<DashboardData>("/api/dashboard");
  const [addDebtOpen, setAddDebtOpen] = useState(false);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-4 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Temir Daftar</h1>
        <Link href="/team">
          <Button variant="outline" size="icon-sm" aria-label="Jamoa">
            <Users />
          </Button>
        </Link>
      </div>

      {loading && (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {data && (
        <>
          <TotalDebtCard total={data.totalOutstanding} />
          <AgingChart aging={data.aging} />
          <TopDebtorsList debtors={data.topDebtors} />
        </>
      )}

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
