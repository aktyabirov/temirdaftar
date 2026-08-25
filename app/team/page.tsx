"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { InactivitySettingsCard } from "@/components/team/inactivity-settings-card";
import { useApi } from "@/lib/use-api";
import { formatDate } from "@/lib/date";
import { openExternalLink } from "@/lib/telegram";
import { Coffee } from "lucide-react";
import type { ShopMember } from "@/lib/types";

const DONATION_URL = "https://taps.uz/aktyabirov/d?amount=30000";

function memberName(member: ShopMember): string {
  const name = [member.first_name, member.last_name].filter(Boolean).join(" ");
  if (name) return name;
  if (member.telegram_username) return `@${member.telegram_username}`;
  return "Foydalanuvchi";
}

export default function TeamPage() {
  const {
    data: inviteData,
    loading: inviteLoading,
    error: inviteError,
    reload: reloadInvite,
  } = useApi<{ link: string }>("/api/shop/invite");
  const {
    data: membersData,
    loading: membersLoading,
    error: membersError,
    reload: reloadMembers,
  } = useApi<{ members: ShopMember[] }>("/api/shop/members");

  const [copied, setCopied] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const handleCopy = async () => {
    if (!inviteData?.link) return;
    await navigator.clipboard.writeText(inviteData.link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRevoke = async () => {
    setRevoking(true);
    try {
      await fetch("/api/shop/invite/revoke", { method: "POST", credentials: "include" });
      reloadInvite();
    } finally {
      setRevoking(false);
    }
  };

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    try {
      await fetch(`/api/shop/members/${id}`, { method: "DELETE", credentials: "include" });
      reloadMembers();
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-4 pb-24">
      <h1 className="text-lg font-semibold">Jamoa</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-normal text-muted-foreground">
            Taklif havolasi
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Bu havolani xodimingizga yuboring — ular Telegram&apos;da ochib, botga /start bosishi
            bilan shu do&apos;konga qo&apos;shiladi.
          </p>

          {inviteLoading && <Skeleton className="h-9 w-full" />}
          {inviteError && <p className="text-sm text-destructive">{inviteError}</p>}

          {inviteData && (
            <div className="flex flex-col gap-2">
              <div className="break-all rounded-md border bg-muted px-3 py-2 text-sm">
                {inviteData.link}
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="flex-1" onClick={handleCopy}>
                  {copied ? "Nusxalandi ✓" : "Nusxalash"}
                </Button>
                <Button size="sm" variant="outline" disabled={revoking} onClick={handleRevoke}>
                  {revoking ? "..." : "Bekor qilish"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-normal text-muted-foreground">A&apos;zolar</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          {membersLoading && (
            <div className="flex flex-col gap-2 px-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          )}

          {membersError && <p className="px-4 text-sm text-destructive">{membersError}</p>}

          {membersData && (
            <ul>
              {membersData.members.map((member) => (
                <li
                  key={member.id}
                  className="flex items-center justify-between gap-2 border-b px-4 py-3 last:border-0"
                >
                  <div className="flex flex-col">
                    <span className="font-medium">{memberName(member)}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(member.created_at)} dan beri
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={member.role === "owner" ? "default" : "secondary"}>
                      {member.role === "owner" ? "Egasi" : "Xodim"}
                    </Badge>
                    {member.role !== "owner" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={removingId === member.id}
                        onClick={() => handleRemove(member.id)}
                      >
                        Olib tashlash
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <InactivitySettingsCard />

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-normal text-muted-foreground">
            Dasturchini qo&apos;llab-quvvatlash
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            Ilova sizga foydali bo&apos;lyaptimi? Uni yagona ishlab chiqaruvchi sifatida
            qo&apos;llab-quvvatlab, rivojlanishiga hissa qo&apos;shishingiz mumkin.
          </p>
          <Button variant="outline" className="gap-2" onClick={() => openExternalLink(DONATION_URL)}>
            <Coffee className="size-4" />
            Bir chashka qahva ulashish
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
