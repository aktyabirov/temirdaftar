"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getTelegramWebApp } from "@/lib/telegram";

type AuthState = "loading" | "ready" | "error";

const TelegramAuthContext = createContext<{ state: AuthState }>({ state: "loading" });

export function useTelegramAuth() {
  return useContext(TelegramAuthContext);
}

export function TelegramProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>("loading");

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const tg = getTelegramWebApp();
      tg?.ready();
      tg?.expand();

      const initData = tg?.initData ?? "";

      try {
        const res = await fetch("/api/auth/telegram", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ initData }),
        });
        if (!cancelled) setState(res.ok ? "ready" : "error");
      } catch {
        if (!cancelled) setState("error");
      }
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state === "loading") {
    return (
      <div className="flex min-h-screen flex-1 items-center justify-center text-sm text-muted-foreground">
        Yuklanmoqda...
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="flex min-h-screen flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-sm text-muted-foreground">
          Xatolik yuz berdi. Ilovani Telegram orqali qayta oching.
        </p>
      </div>
    );
  }

  return (
    <TelegramAuthContext.Provider value={{ state }}>{children}</TelegramAuthContext.Provider>
  );
}
