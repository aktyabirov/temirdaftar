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
import type { Debtor } from "@/lib/types";

type AddDebtorSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  // When set, the sheet edits this debtor (PATCH) instead of creating a new
  // one (POST).
  editingDebtor?: Debtor | null;
};

export function AddDebtorSheet({
  open,
  onOpenChange,
  onCreated,
  editingDebtor,
}: AddDebtorSheetProps) {
  const isEditing = !!editingDebtor;
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    setError(null);
    if (editingDebtor) {
      setFullName(editingDebtor.full_name);
      setPhone(editingDebtor.phone ?? "");
      setNotes(editingDebtor.notes ?? "");
    } else {
      setFullName("");
      setPhone("");
      setNotes("");
    }
  }, [open, editingDebtor]);

  const canSubmit = fullName.trim().length > 0;

  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);

    try {
      const url = isEditing ? `/api/debtors/${editingDebtor.id}` : "/api/debtors";
      const res = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phone.trim() || undefined,
          notes: notes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Saqlab bo'lmadi");

      onOpenChange(false);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xatolik yuz berdi");
    } finally {
      setSubmitting(false);
    }
  }, [canSubmit, fullName, phone, notes, isEditing, editingDebtor, onOpenChange, onCreated]);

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
          <SheetTitle>{isEditing ? "Qarzdorni tahrirlash" : "Yangi qarzdor"}</SheetTitle>
          <SheetDescription>Qarzdorning ma&apos;lumotlarini kiriting</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-4 px-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="full_name">Ism familiya</Label>
            <Input
              id="full_name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="phone">Telefon (ixtiyoriy)</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+998 90 123 45 67"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="notes">Izoh (ixtiyoriy)</Label>
            <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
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
