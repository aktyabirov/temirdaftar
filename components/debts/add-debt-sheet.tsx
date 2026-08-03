"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApi } from "@/lib/use-api";
import { useTelegramMainButton } from "@/lib/telegram";
import type { DebtorWithBalance } from "@/lib/types";

type AddDebtSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  debtorId?: string;
  debtorName?: string;
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function AddDebtSheet({
  open,
  onOpenChange,
  onCreated,
  debtorId,
  debtorName,
}: AddDebtSheetProps) {
  const needsPicker = !debtorId;
  const { data } = useApi<{ debtors: DebtorWithBalance[] }>(needsPicker && open ? "/api/debtors" : "");

  const [search, setSearch] = useState("");
  const [selectedDebtorId, setSelectedDebtorId] = useState<string | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [newDebtorName, setNewDebtorName] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [debtDate, setDebtDate] = useState(todayIso());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSearch("");
      setSelectedDebtorId(null);
      setCreatingNew(false);
      setNewDebtorName("");
      setAmount("");
      setDescription("");
      setDebtDate(todayIso());
      setError(null);
    }
  }, [open]);

  const filteredDebtors = useMemo(() => {
    const all = data?.debtors ?? [];
    if (!search.trim()) return all;
    return all.filter((d) => d.full_name.toLowerCase().includes(search.trim().toLowerCase()));
  }, [data, search]);

  const canSubmit = needsPicker
    ? (creatingNew ? newDebtorName.trim().length > 0 : !!selectedDebtorId) && amount.trim().length > 0
    : amount.trim().length > 0;

  const handleSubmit = useCallback(async () => {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Summani to'g'ri kiriting");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let targetDebtorId = debtorId;

      if (needsPicker) {
        if (creatingNew) {
          const res = await fetch("/api/debtors", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ full_name: newDebtorName.trim() }),
          });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error ?? "Qarzdorni yaratib bo'lmadi");
          targetDebtorId = json.debtor.id;
        } else {
          targetDebtorId = selectedDebtorId ?? undefined;
        }
      }

      if (!targetDebtorId) {
        setError("Qarzdorni tanlang");
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/debts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          debtor_id: targetDebtorId,
          amount: numericAmount,
          description: description.trim() || undefined,
          debt_date: debtDate,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Qarzni saqlab bo'lmadi");

      onOpenChange(false);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xatolik yuz berdi");
    } finally {
      setSubmitting(false);
    }
  }, [
    amount,
    debtorId,
    needsPicker,
    creatingNew,
    newDebtorName,
    selectedDebtorId,
    description,
    debtDate,
    onOpenChange,
    onCreated,
  ]);

  useTelegramMainButton({
    text: "Saqlash",
    visible: open,
    disabled: !canSubmit || submitting,
    onClick: handleSubmit,
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Yangi qarz qo&apos;shish</SheetTitle>
          <SheetDescription>
            {debtorName ? `${debtorName} uchun yangi qarz` : "Qarzdorni tanlang yoki yangisini qo'shing"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-4 px-4">
          {needsPicker && (
            <div className="flex flex-col gap-2">
              <Label>Qarzdor</Label>
              {!creatingNew ? (
                <>
                  <Input
                    placeholder="Qidirish..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <div className="max-h-40 overflow-y-auto rounded-md border">
                    {filteredDebtors.length === 0 ? (
                      <p className="p-3 text-sm text-muted-foreground">Topilmadi</p>
                    ) : (
                      filteredDebtors.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedDebtorId(d.id)}
                          className={`block w-full border-b px-3 py-2 text-left text-sm last:border-0 ${
                            selectedDebtorId === d.id ? "bg-muted font-medium" : ""
                          }`}
                        >
                          {d.full_name}
                        </button>
                      ))
                    )}
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setCreatingNew(true)}>
                    Yangi qarzdor qo&apos;shish
                  </Button>
                </>
              ) : (
                <>
                  <Input
                    placeholder="Ism familiya"
                    value={newDebtorName}
                    onChange={(e) => setNewDebtorName(e.target.value)}
                    autoFocus
                  />
                  <Button variant="outline" size="sm" onClick={() => setCreatingNew(false)}>
                    Ro&apos;yxatdan tanlash
                  </Button>
                </>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="amount">Summa (so&apos;m)</Label>
            <Input
              id="amount"
              type="number"
              inputMode="decimal"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="description">Izoh</Label>
            <Input
              id="description"
              placeholder="Masalan: 2 qop un, 1 quti choy"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="debt_date">Sana</Label>
            <Input
              id="debt_date"
              type="date"
              value={debtDate}
              onChange={(e) => setDebtDate(e.target.value)}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <SheetFooter>
          <Button disabled={!canSubmit || submitting} onClick={handleSubmit}>
            {submitting ? "Saqlanmoqda..." : "Saqlash"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
