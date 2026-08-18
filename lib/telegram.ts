"use client";

import { useEffect } from "react";

export type TelegramWebApp = {
  ready: () => void;
  expand: () => void;
  initData: string;
  colorScheme: "light" | "dark";
  BackButton: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  MainButton: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
    setParams: (params: {
      text?: string;
      color?: string;
      text_color?: string;
      is_active?: boolean;
    }) => void;
  };
  HapticFeedback?: {
    notificationOccurred: (type: "error" | "success" | "warning") => void;
    impactOccurred: (style: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
  };
  showConfirm?: (message: string, callback: (confirmed: boolean) => void) => void;
};

declare global {
  interface Window {
    Telegram?: {
      WebApp: TelegramWebApp;
    };
  }
}

export function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === "undefined") return null;
  return window.Telegram?.WebApp ?? null;
}

// Native-feeling confirm dialog inside Telegram; falls back to the browser's
// confirm() when testing outside Telegram (e.g. local dev).
export function confirmAction(message: string): Promise<boolean> {
  const tg = getTelegramWebApp();
  if (tg?.showConfirm) {
    return new Promise((resolve) => tg.showConfirm!(message, resolve));
  }
  if (typeof window !== "undefined") {
    return Promise.resolve(window.confirm(message));
  }
  return Promise.resolve(false);
}

// Shows Telegram's native MainButton while a form/sheet is open, wired to onClick.
export function useTelegramMainButton(options: {
  text: string;
  visible: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const { text, visible, disabled, onClick } = options;

  useEffect(() => {
    const tg = getTelegramWebApp();
    if (!tg) return;

    if (!visible) {
      tg.MainButton.hide();
      return;
    }

    tg.MainButton.setParams({ text, is_active: !disabled });
    tg.MainButton.show();
    tg.MainButton.onClick(onClick);

    return () => {
      tg.MainButton.offClick(onClick);
      tg.MainButton.hide();
    };
  }, [text, visible, disabled, onClick]);
}
