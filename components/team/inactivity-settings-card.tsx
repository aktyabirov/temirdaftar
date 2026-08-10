"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useApi } from "@/lib/use-api";

type SettingsResponse =
  | { isOwner: false }
  | { isOwner: true; enabled: boolean; email: string };

export function InactivitySettingsCard() {
  const { data, loading, reload } = useApi<SettingsResponse>("/api/shop/settings");

  const [enabled, setEnabled] = useState(false);
  const [email, setEmail] = useState("");
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (data?.isOwner && !initialized) {
      setEnabled(data.enabled);
      setEmail(data.email);
      setInitialized(true);
    }
  }, [data, initialized]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const res = await fetch("/api/shop/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ enabled, email: enabled ? email.trim() : null }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Saqlab bo'lmadi");
      setSaved(true);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xatolik yuz berdi");
    } finally {
      setSaving(false);
    }
  }, [enabled, email, reload]);

  if (loading) {
    return <Skeleton className="h-32 w-full" />;
  }

  // Staff don't see this at all — it's an owner-only, business-continuity
  // setting, not something everyday app usage needs.
  if (!data?.isOwner) return null;

  const canSave = !enabled || email.trim().length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-normal text-muted-foreground">
          Uzoq vaqt faol bo&apos;lmasam
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          Agar uzoq muddat (30 kundan ortiq) ilovaga kirmasangiz, kiritgan email manzilingizga
          qarzdorlar ro&apos;yxati yuborilishi mumkin.
        </p>

        <div className="flex items-center justify-between">
          <Label htmlFor="inactivity-enabled">Yoqilgan</Label>
          <Button
            id="inactivity-enabled"
            type="button"
            size="sm"
            variant={enabled ? "default" : "outline"}
            onClick={() => {
              setEnabled((v) => !v);
              setSaved(false);
            }}
          >
            {enabled ? "Ha" : "Yo'q"}
          </Button>
        </div>

        {enabled && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="inactivity-email">Email</Label>
            <Input
              id="inactivity-email"
              type="email"
              placeholder="email@misol.uz"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSaved(false);
              }}
            />
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button size="sm" disabled={!canSave || saving} onClick={handleSave}>
          {saving ? "Saqlanmoqda..." : saved ? "Saqlandi ✓" : "Saqlash"}
        </Button>
      </CardContent>
    </Card>
  );
}
