"use client";

import { useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { useApi } from "@/lib/use-api";
import { formatDate } from "@/lib/date";
import type { Announcement } from "@/lib/types";

export function NotificationBell() {
  const { data } = useApi<{ announcements: Announcement[]; unreadCount: number }>(
    "/api/announcements"
  );
  const [open, setOpen] = useState(false);
  // Once the sheet's been opened this session, treat it as read locally
  // rather than refetching — avoids an extra round trip just to zero a badge.
  const [dismissed, setDismissed] = useState(false);

  const unreadCount = dismissed ? 0 : (data?.unreadCount ?? 0);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next && !dismissed) {
      setDismissed(true);
      fetch("/api/announcements/mark-seen", { method: "POST", credentials: "include" });
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="E'lonlar"
        className="relative"
        onClick={() => handleOpenChange(true)}
      >
        <Bell />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] text-destructive-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>

      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>E&apos;lonlar</SheetTitle>
            <SheetDescription>Ilovadagi yangiliklar</SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-3 px-4 pb-4">
            {!data || data.announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground">Hozircha e&apos;lonlar yo&apos;q</p>
            ) : (
              data.announcements.map((a) => (
                <div key={a.id} className="rounded-md border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-medium">{a.title}</h3>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDate(a.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{a.body}</p>
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
