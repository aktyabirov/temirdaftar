"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AddDebtorSheet } from "@/components/debtors/add-debtor-sheet";
import { useApi } from "@/lib/use-api";
import { formatSom } from "@/lib/currency";
import { AGING_BUCKET_META, isAgingBucketKey } from "@/lib/aging";
import type { DebtorWithBalance } from "@/lib/types";

export default function DebtorsPage() {
  const searchParams = useSearchParams();
  const bucketParam = searchParams.get("bucket");
  const bucket = bucketParam && isAgingBucketKey(bucketParam) ? bucketParam : null;
  const bucketMeta = bucket ? AGING_BUCKET_META.find((b) => b.key === bucket) : null;

  const apiUrl = bucket ? `/api/debtors?bucket=${bucket}` : "/api/debtors";
  const { data, loading, error, reload } = useApi<{ debtors: DebtorWithBalance[] }>(apiUrl);
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  const filtered = useMemo(() => {
    const all = data?.debtors ?? [];
    if (!search.trim()) return all;
    return all.filter((d) => d.full_name.toLowerCase().includes(search.trim().toLowerCase()));
  }, [data, search]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-4 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Qarzdorlar</h1>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          + Qo&apos;shish
        </Button>
      </div>

      {bucketMeta && (
        <Link
          href="/debtors"
          className="inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs"
        >
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: bucketMeta.color }}
          />
          {bucketMeta.label} qarzdorlari
          <span className="text-muted-foreground">×</span>
        </Link>
      )}

      <Input
        placeholder="Qidirish..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading && (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {data && filtered.length === 0 && (
        <p className="text-sm text-muted-foreground">Qarzdorlar topilmadi</p>
      )}

      {filtered.length > 0 && (
        <ul className="rounded-md border">
          {filtered.map((debtor) => (
            <li key={debtor.id} className="border-b last:border-0">
              <Link
                href={`/debtors/${debtor.id}`}
                className="flex items-center justify-between px-4 py-3 active:bg-muted"
              >
                <span className="font-medium">{debtor.full_name}</span>
                <span className="tabular-nums text-sm">
                  {debtor.outstanding > 0 ? formatSom(debtor.outstanding) : "—"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <AddDebtorSheet open={addOpen} onOpenChange={setAddOpen} onCreated={reload} />
    </main>
  );
}
