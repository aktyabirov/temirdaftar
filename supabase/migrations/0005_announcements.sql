create table announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- Same defense-in-depth pattern as every other table: no policies, so
-- anon/authenticated get nothing even if a client-side key is ever used by
-- mistake; only the service-role key (which bypasses RLS) can read it.
alter table announcements enable row level security;
grant select on announcements to service_role;

-- Per Telegram identity, not per shop — one seller reading an announcement
-- shouldn't mark it seen for a coworker who hasn't opened the app yet.
alter table shop_members add column last_seen_announcement_at timestamptz;
