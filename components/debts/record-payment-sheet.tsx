"use client";

import { useCallback, useEffect, useState } from "react";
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
import { useTelegramMainButton } from "@/lib/telegram";
import { formatCurrency, type CurrencyCode } from "@/lib/currency";

type RecordPaymentSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRecorded: () => void;
  debtId: string | null;
  remaining: number;
  currency: CurrencyCode;
};

export function RecordPaymentSheet({
  open,
  onOpenChange,
  onRecorded,
  debtId,
  remaining,
  currency,
}: RecordPaymentSheetProps) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAmount(remaining > 0 ? String(remaining) : "");
      setNote("");
      setError(null);
    }
  }, [open, remaining]);

  const numericAmount = Number(amount);
  const canSubmit =
    !!debtId && Number.isFinite(numericAmount) && numericAmount > 0 && numericAmount <= remaining;

  const handleSubmit = useCallback(async () => {
    if (!debtId || !canSubmit) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/debts/${debtId}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ amount: numericAmount, note: note.trim() || undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "To'lovni saqlab bo'lmadi");

      onOpenChange(false);
      onRecorded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xatolik yuz berdi");
    } finally {
      setSubmitting(false);
    }
  }, [debtId, canSubmit, numericAmount, note, onOpenChange, onRecorded]);

  useTelegramMainButton({
    text: "To'lovni saqlash",
    visible: open,
    disabled: !canSubmit || submitting,
    onClick: handleSubmit,
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>To&apos;lovni qayd etish</SheetTitle>
          <SheetDescription>Qolgan qarz: {formatCurrency(remaining, currency)}</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-4 px-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="payment_amount">Summa</Label>
            <Input
              id="payment_amount"
              type="number"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="payment_note">Izoh (ixtiyoriy)</Label>
            <Input id="payment_note" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <SheetFooter>
          <Button disabled={!canSubmit || submitting} onClick={handleSubmit}>
            {submitting ? "Saqlanmoqda..." : "To'lovni saqlash"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
