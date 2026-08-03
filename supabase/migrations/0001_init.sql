create extension if not exists "pgcrypto";

create table shops (
  id uuid primary key default gen_random_uuid(),
  telegram_user_id bigint not null unique,
  telegram_username text,
  display_name text,
  first_name text,
  last_name text,
  created_at timestamptz not null default now()
);

create table debtors (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  full_name text not null,
  phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
create index idx_debtors_shop_id on debtors(shop_id);

create table debts (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  debtor_id uuid not null references debtors(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  description text,
  debt_date date not null default current_date,
  due_date date,
  created_at timestamptz not null default now()
);
create index idx_debts_shop_id on debts(shop_id);
create index idx_debts_debtor_id on debts(debtor_id);
create index idx_debts_shop_debt_date on debts(shop_id, debt_date);

create table payments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references shops(id) on delete cascade,
  debt_id uuid not null references debts(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  paid_at timestamptz not null default now(),
  note text
);
create index idx_payments_debt_id on payments(debt_id);
create index idx_payments_shop_id on payments(shop_id);

create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_debtors_updated_at
  before update on debtors
  for each row execute function set_updated_at();

-- Remaining balance is always computed, never stored, so it can never drift
-- out of sync with the payments that were actually recorded.
create view debts_with_balance as
select
  d.*,
  d.amount - coalesce(p.paid, 0) as remaining,
  (d.amount - coalesce(p.paid, 0)) <= 0 as is_settled
from debts d
left join (
  select debt_id, sum(amount) as paid from payments group by debt_id
) p on p.debt_id = d.id;

alter table debtors enable row level security;
alter table debts enable row level security;
alter table payments enable row level security;
-- Intentionally no policies defined: all access goes through the service-role
-- key from trusted server code, which bypasses RLS anyway. This just blocks
-- any accidental use of an anon key from reading/writing anything.

-- service_role bypasses RLS but still needs table-level grants to touch
-- anything at all; anon/authenticated intentionally get nothing since no
-- client ever talks to Supabase directly.
grant select, insert, update, delete on shops, debtors, debts, payments to service_role;
grant select on debts_with_balance to service_role;
