-- Opt-in business-continuity feature: an owner can leave an email so that if
-- the shop goes quiet for a long time, someone can be notified with the
-- outstanding debtor list. Owner-only setting (lives on shops, not
-- shop_members) since it's about the business, not an individual account.
alter table shops add column inactivity_notify_enabled boolean not null default false;
alter table shops add column inactivity_notify_email text;

-- Updated on every successful login so inactivity can actually be measured.
alter table shop_members add column last_active_at timestamptz;
