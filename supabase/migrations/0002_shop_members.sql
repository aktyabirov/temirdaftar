-- Splits the shop/telegram-identity 1:1 assumption from 0001 into a proper
-- many-to-one relationship: a shop can now have multiple Telegram identities
-- (owner + staff) attached to it via shop_members, joined through invite links.

create table shop_members (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  telegram_user_id bigint not null unique,
  telegram_username text,
  first_name text,
  last_name text,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now()
);
create index idx_shop_members_shop_id on shop_members(shop_id);

create table shop_invites (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  token text not null unique,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index idx_shop_invites_shop_id on shop_invites(shop_id);

alter table shop_members enable row level security;
alter table shop_invites enable row level security;
grant select, insert, update, delete on shop_members, shop_invites to service_role;

-- Carry over each existing shop's telegram identity into shop_members as its
-- owner before dropping those columns from shops.
insert into shop_members (shop_id, telegram_user_id, telegram_username, first_name, last_name, role)
select id, telegram_user_id, telegram_username, first_name, last_name, 'owner'
from shops;

alter table shops drop column telegram_user_id;
alter table shops drop column telegram_username;
alter table shops drop column first_name;
alter table shops drop column last_name;
