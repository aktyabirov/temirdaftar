import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session-token";

const PUBLIC_API_PATHS = new Set([
  "/api/auth/telegram",
  "/api/telegram/webhook",
  // Vercel's cron caller has no shop session cookie — these routes protect
  // themselves with a CRON_SECRET bearer token check instead.
  "/api/cron/backup",
  "/api/cron/due-reminders",
]);

export async function proxy(request: NextRequest) {
  if (PUBLIC_API_PATHS.has(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
