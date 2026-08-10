# TemirDaftar

A Telegram Mini App debt book ("qarz daftari") for local shops in Uzbekistan.
Shop owners open it from inside Telegram — their Telegram identity is their
account, no separate login. Tracks debtors, individual debts, payments, and
shows a dashboard with total outstanding debt and aging (0–30 / 31–60 / 61–90 /
90+ days). A shop can have multiple Telegram users attached to it (owner +
staff) via an invite link, so several sellers can share one store's data.

## Stack

Next.js (App Router) + TypeScript + Tailwind + shadcn/ui, Supabase (Postgres,
service-role only, no client-side DB access), Telegram Mini Apps `initData`
for auth, `jose` for the session cookie. A Telegram webhook (`/api/telegram/webhook`)
handles `/start` and replies with a welcome message + "Open app" button, so
first-time users aren't stuck hunting for the Menu Button — it also processes
invite-link joins (`/start inv_<token>`) before that reply goes out.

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

See `.env.example`. All server-only (never `NEXT_PUBLIC_*`):

- `TELEGRAM_BOT_TOKEN` — from [@BotFather](https://t.me/BotFather)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` — from your Supabase project settings
- `SESSION_SECRET` — random 32+ byte secret, e.g. `openssl rand -base64 32`
- `TELEGRAM_WEBHOOK_SECRET` — random secret, **alphanumeric only** (Telegram
  rejects `+`/`/`/`=`), e.g. `openssl rand -hex 32`
- `APP_URL` — your deployed URL (e.g. `https://temirdaftar-one.vercel.app`), used
  in the `/start` welcome message's button

## Multi-user shops (team feature)

`/team` (linked from the dashboard header) shows:
- A reusable invite link (`https://t.me/<bot>?start=inv_<token>`) — share it
  with a seller; when they open it and hit `/start`, the webhook links their
  Telegram identity to your shop as `staff` (see `joinShopViaInvite` in
  `app/api/telegram/webhook/route.ts`). "Bekor qilish" revokes the current
  link and issues a fresh token.
- The member list, with a remove button for staff (the `owner` row can't be
  removed — enforced both in the UI and in `app/api/shop/members/[id]/route.ts`).

Schema: `shop_members` (one row per Telegram identity, `role` owner/staff)
replaced the old 1:1 `shops.telegram_user_id` column from migration `0001`;
`shop_invites` holds the reusable tokens. See `supabase/migrations/0002_shop_members.sql`.

## Currencies, receipts, and announcements

- **Currency**: each debt has a `currency` (`UZS`/`USD`/`RUB`, `lib/currency.ts`).
  Totals are never converted or blended across currencies — the dashboard
  (`app/page.tsx`) renders one section per currency the shop actually has
  debt in, and `/api/dashboard` groups everything server-side per currency.
- **Receipts**: `AddDebtSheet` compresses the picked photo client-side
  (`lib/image.ts`) before uploading to the private `receipts` Storage bucket
  via `/api/receipts/upload`; viewing goes through a signed URL generated
  fresh per request in `/api/debtors/[id]/route.ts` (`receipt_url`), never a
  stored public link.
- **Announcements**: no admin UI — publish an update by inserting a row
  directly in Supabase (`insert into announcements (title, body) values (...)`).
  The bell icon in the dashboard header reads unread count per Telegram
  identity via `shop_members.last_seen_announcement_at` (the session cookie
  now carries `memberId` alongside `shopId` for this — see `lib/session.ts`).

Schema: `supabase/migrations/0003_debts_currency.sql`, `0004_debt_receipts.sql`
(also recreates the `debts_with_balance` view — Postgres views freeze their
column list at creation, so adding columns to `debts` doesn't propagate on
its own), `0005_announcements.sql`.

## Inactivity notify (business continuity)

An owner-only toggle on `/team` (`components/team/inactivity-settings-card.tsx`):
if enabled, an email is saved on `shops.inactivity_notify_email`. There is
**no automated sending** — this is a manual, developer-run process by design.
`shop_members.last_active_at` is updated on every login (`app/api/auth/telegram/route.ts`),
so inactivity can actually be measured. Query it directly in Supabase when you
want to check status:

```sql
-- Shops with the feature enabled, and their owner's contact
select s.id as shop_id, s.inactivity_notify_email,
  sm.first_name, sm.last_name, sm.telegram_username, sm.last_active_at
from shops s
join shop_members sm on sm.shop_id = s.id and sm.role = 'owner'
where s.inactivity_notify_enabled = true;

-- Of those, owners inactive 60+ days (or never logged in again after enabling)
select s.id as shop_id, s.inactivity_notify_email,
  sm.first_name, sm.last_name, sm.last_active_at,
  extract(day from now() - sm.last_active_at) as days_inactive
from shops s
join shop_members sm on sm.shop_id = s.id and sm.role = 'owner'
where s.inactivity_notify_enabled = true
  and (sm.last_active_at is null or sm.last_active_at < now() - interval '60 days')
order by sm.last_active_at asc nulls first;

-- Full debtor/debt list for a specific shop, to compile into the email
select d.full_name as debtor_name, d.phone, dt.amount, dt.currency, dt.description,
  dt.debt_date, dt.amount - coalesce((select sum(amount) from payments p where p.debt_id = dt.id), 0) as remaining
from debtors d
join debts dt on dt.debtor_id = d.id
where d.shop_id = '<SHOP_ID>'
order by d.full_name, dt.debt_date;
```

Schema: `supabase/migrations/0006_inactivity_notify.sql`.

## Nightly database backup

`vercel.json` schedules a daily Vercel Cron hit to `/api/cron/backup` at
`50 18 * * *` UTC (23:50 Tashkent, UZT is UTC+5 year-round, no DST). The route
dumps every table (`shops` through `announcements`) as plain `insert into ...`
SQL statements — restorable by running it after the migrations on a fresh
Supabase project — and sends the file to `BACKUP_TELEGRAM_CHAT_ID` via the
bot's `sendDocument`. It does **not** include Storage (receipt photos), only
database tables. The route is exempt from the session-cookie gate in
`proxy.ts` (Vercel's cron caller has none) and instead checks
`Authorization: Bearer $CRON_SECRET`, which Vercel sends automatically once
`CRON_SECRET` is set as an env var — no code change needed to wire that up.

No schema change for this one — just env vars and a deploy.

## Deploying

1. Create a Supabase project, run migrations **`0001` through `0006` in
   order** against it (Supabase Studio SQL editor, or `supabase db push`
   once linked).
2. Deploy to Vercel, set all eight env vars in the project settings (including `APP_URL`
   pointing at the Vercel URL itself).
3. In BotFather: `/mybots` → your bot → **Bot Settings** → **Menu Button** →
   set the URL to your deployed Vercel URL (or use `/newapp` to register it as
   a Mini App).
4. Register the webhook so `/start` gets a reply (one-time, after deploying):
   ```bash
   curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" \
     -d "url=$APP_URL/api/telegram/webhook" \
     -d "secret_token=$TELEGRAM_WEBHOOK_SECRET"
   ```
5. Open the bot in Telegram and confirm it loads with no login screen; send
   `/start` and confirm you get the welcome message with an "Ilovani ochish"
   button.
