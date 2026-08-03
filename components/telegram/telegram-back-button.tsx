"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getTelegramWebApp } from "@/lib/telegram";

export function TelegramBackButton() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const tg = getTelegramWebApp();
    if (!tg) return;

    if (pathname === "/") {
      tg.BackButton.hide();
      return;
    }

    const onClick = () => router.back();
    tg.BackButton.show();
    tg.BackButton.onClick(onClick);

    return () => {
      tg.BackButton.offClick(onClick);
    };
  }, [pathname, router]);

  return null;
}
