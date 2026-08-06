-- receipt_path stores the Storage object key (not a URL) — the bucket is
-- private, so viewing requires a signed URL generated server-side per
-- request via the service-role client, same trust model as every other
-- table in this app.
alter table debts add column receipt_path text;

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

-- A view's column list is frozen at creation — `select d.*` doesn't pick up
-- columns added to the underlying table afterward (currency in 0003,
-- receipt_path just above). CREATE OR REPLACE can only append columns at the
-- very end, but d.* now inserts currency/receipt_path before the existing
-- remaining/is_settled columns, so the view has to be dropped and recreated.
drop view debts_with_balance;

create view debts_with_balance as
select
  d.*,
  d.amount - coalesce(p.paid, 0) as remaining,
  (d.amount - coalesce(p.paid, 0)) <= 0 as is_settled
from debts d
left join (
  select debt_id, sum(amount) as paid from payments group by debt_id
) p on p.debt_id = d.id;

grant select on debts_with_balance to service_role;
