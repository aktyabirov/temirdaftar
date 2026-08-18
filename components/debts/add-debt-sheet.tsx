"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { CURRENCIES, type CurrencyCode } from "@/lib/currency";
import { compressImage } from "@/lib/image";
import type { DebtorWithBalance, DebtWithBalance } from "@/lib/types";

type AddDebtSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  debtorId?: string;
  debtorName?: string;
  // When set, the sheet edits this debt (PATCH) instead of creating a new
  // one (POST) — the debtor is fixed, no picker shown.
  editingDebt?: DebtWithBalance | null;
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
  editingDebt,
}: AddDebtSheetProps) {
  const isEditing = !!editingDebt;
  const needsPicker = !debtorId && !isEditing;
  const { data } = useApi<{ debtors: DebtorWithBalance[] }>(needsPicker && open ? "/api/debtors" : "");

  const [search, setSearch] = useState("");
  const [selectedDebtorId, setSelectedDebtorId] = useState<string | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [newDebtorName, setNewDebtorName] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("UZS");
  const [description, setDescription] = useState("");
  const [debtDate, setDebtDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [receiptPath, setReceiptPath] = useState<string | null>(null);
  const [receiptUploading, setReceiptUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    setSearch("");
    setSelectedDebtorId(null);
    setCreatingNew(false);
    setNewDebtorName("");
    setError(null);
    setReceiptUploading(false);

    if (editingDebt) {
      setAmount(String(editingDebt.amount));
      setCurrency(editingDebt.currency);
      setDescription(editingDebt.description ?? "");
      setDebtDate(editingDebt.debt_date);
      setDueDate(editingDebt.due_date ?? "");
      setReceiptPath(editingDebt.receipt_path);
      setReceiptPreviewUrl(editingDebt.receipt_url ?? null);
    } else {
      setAmount("");
      setCurrency("UZS");
      setDescription("");
      setDebtDate(todayIso());
      setDueDate("");
      setReceiptPreviewUrl(null);
      setReceiptPath(null);
    }
  }, [open, editingDebt]);

  const filteredDebtors = useMemo(() => {
    const all = data?.debtors ?? [];
    if (!search.trim()) return all;
    return all.filter((d) => d.full_name.toLowerCase().includes(search.trim().toLowerCase()));
  }, [data, search]);

  const canSubmit =
    (needsPicker
      ? (creatingNew ? newDebtorName.trim().length > 0 : !!selectedDebtorId) && amount.trim().length > 0
      : amount.trim().length > 0) && !receiptUploading;

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setReceiptUploading(true);
    setReceiptPath(null);
    setError(null);

    try {
      const compressed = await compressImage(file);
      setReceiptPreviewUrl(URL.createObjectURL(compressed));

      const formData = new FormData();
      formData.append("file", compressed, "receipt.jpg");

      const res = await fetch("/api/receipts/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Chekni yuklab bo'lmadi");
      setReceiptPath(json.path);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chekni yuklab bo'lmadi");
      setReceiptPreviewUrl(null);
    } finally {
      setReceiptUploading(false);
    }
  }, []);

  const handleRemoveReceipt = useCallback(() => {
    setReceiptPath(null);
    setReceiptPreviewUrl(null);
  }, []);

  const handleSubmit = useCallback(async () => {
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Summani to'g'ri kiriting");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (isEditing && editingDebt) {
        const res = await fetch(`/api/debts/${editingDebt.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            amount: numericAmount,
            currency,
            description: description.trim() || undefined,
            debt_date: debtDate,
            due_date: dueDate || undefined,
            receipt_path: receiptPath ?? undefined,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Qarzni yangilab bo'lmadi");

        onOpenChange(false);
        onCreated();
        return;
      }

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
          currency,
          description: description.trim() || undefined,
          debt_date: debtDate,
          due_date: dueDate || undefined,
          receipt_path: receiptPath ?? undefined,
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
    currency,
    debtorId,
    needsPicker,
    creatingNew,
    newDebtorName,
    selectedDebtorId,
    description,
    debtDate,
    dueDate,
    receiptPath,
    isEditing,
    editingDebt,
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
          <SheetTitle>{isEditing ? "Qarzni tahrirlash" : "Yangi qarz qo'shish"}</SheetTitle>
          <SheetDescription>
            {isEditing
              ? "Qarz ma'lumotlarini o'zgartiring"
              : debtorName
                ? `${debtorName} uchun yangi qarz`
                : "Qarzdorni tanlang yoki yangisini qo'shing"}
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
            <Label>Valyuta</Label>
            <div className="grid grid-cols-3 gap-2">
              {CURRENCIES.map((c) => (
                <Button
                  key={c.code}
                  type="button"
                  variant={currency === c.code ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrency(c.code)}
                >
                  {c.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="amount">Summa</Label>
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

          <div className="flex flex-col gap-2">
            <Label htmlFor="due_date">To&apos;lov muddati (ixtiyoriy)</Label>
            <Input
              id="due_date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Chek (ixtiyoriy)</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileChange}
            />
            {receiptPreviewUrl ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={receiptPreviewUrl}
                  alt="Chek"
                  className="h-16 w-16 rounded-md border object-cover"
                />
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">
                    {receiptUploading ? "Yuklanmoqda..." : receiptPath ? "Yuklandi ✓" : ""}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleRemoveReceipt}
                    disabled={receiptUploading}
                  >
                    O&apos;chirish
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                📷 Chek rasmini qo&apos;shish
              </Button>
            )}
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
