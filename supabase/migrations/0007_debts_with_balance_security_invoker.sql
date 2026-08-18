-- Without this, the view runs with its owner's privileges (bypassing RLS)
-- regardless of who queries it. service_role already bypasses RLS on its
-- own via BYPASSRLS, so this changes nothing for how the app actually uses
-- the view — it only matters if a lower-privileged role (anon/authenticated)
-- ever queries it, in which case it should be blocked like every other
-- table in this schema, not silently bypass RLS via the view owner.
alter view debts_with_balance set (security_invoker = true);
