import "server-only";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
  type Session,
} from "@/lib/session-token";

// Call from a Route Handler after verifying Telegram initData.
export async function setSessionCookie(shopId: string, memberId: string) {
  const token = await signSessionToken({ shopId, memberId });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

// Call from Route Handlers / Server Components that need the full session
// (currently just announcements, which track "seen" per member).
export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
}

// Convenience wrapper for the many routes that only need the shop id.
export async function getShopId(): Promise<string | null> {
  const session = await getSession();
  return session?.shopId ?? null;
}
