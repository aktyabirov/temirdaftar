-- Debts can now be recorded in currencies other than so'm. Existing rows
-- default to UZS, which is correct — that's the only currency the app has
-- ever supported until now.
alter table debts add column currency text not null default 'UZS'
  check (currency in ('UZS', 'USD', 'RUB'));
