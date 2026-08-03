# TemirDaftar

A Telegram Mini App debt book ("qarz daftari") for local shops in Uzbekistan.
Shop owners open it from inside Telegram — their Telegram identity is their
account, no separate login. Tracks debtors, individual debts, payments, and
shows a dashboard with total outstanding debt and aging (0–30 / 31–60 / 61–90 /
90+ days).

## Stack

Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, Supabase (Postgres,
service-role only, no client-side DB access), Telegram Mini Apps `initData`
for auth, `jose` for the session cookie, `recharts` for the aging chart.

## Local development

1. Copy `.env.example` to `.env.local` and fill in the values (see below).
2. `npm install`
3. `npm run dev` — visit `http://localhost:3000`. Outside of Telegram, the
   auth route falls back to a dev-only fake user when `NODE_ENV=development`
   and no `initData` is present (see `app/api/auth/telegram/route.ts`) — this
   never runs in production.

### Local Supabase (optional, recommended for development)

If you have Docker running, you can spin up a local Postgres + Supabase stack
instead of pointing at the cloud project:

```bash
npx supabase start   # applies supabase/migrations automatically
npx supabase stop    # when done
```

`npx supabase start` prints a local `SUPABASE_URL` (`http://127.0.0.1:54321`)
and `service_role` key — put those in `.env.local`. Run `npx supabase db reset`
after changing a migration to reapply the schema from scratch.

## Environment variables

See `.env.example`. All four are server-only (never `NEXT_PUBLIC_*`):

- `TELEGRAM_BOT_TOKEN` — from [@BotFather](https://t.me/BotFather)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — from your Supabase project settings
- `SESSION_SECRET` — random 32+ byte secret, e.g. `openssl rand -base64 32`

## Deploying

1. Create a Supabase project, run `supabase/migrations/0001_init.sql` against
   it (Supabase Studio SQL editor, or `supabase db push` once linked).
2. Deploy to Vercel, set the four env vars in the project settings.
3. In BotFather: `/mybots` → your bot → **Bot Settings** → **Menu Button** →
   set the URL to your deployed Vercel URL (or use `/newapp` to register it as
   a Mini App).
4. Open the bot in Telegram and confirm it loads with no login screen.
