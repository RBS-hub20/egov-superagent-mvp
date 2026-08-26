-- Enable row level security on every table in the public schema.
--
-- Addresses Supabase's `rls_disabled_in_public` advisory: a table in `public`
-- with RLS off is readable and writable by anyone holding the anon key, which
-- ships in the browser. These tables hold passport numbers, passenger names and
-- itineraries.
--
-- The model this project already uses, now applied uniformly:
--
--   * RLS on, with no policy for `anon` or `authenticated` on any table that
--     holds personal data. Those roles then read nothing and write nothing.
--   * All application access goes through this app's route handlers with the
--     service role key. `service_role` has BYPASSRLS, so it is unaffected.
--   * The one deliberate exception, `etravel_order_events`, keeps its existing
--     public SELECT policy. It carries an id and a kind and no traveller data,
--     and the owner console's Realtime subscription depends on it. This
--     migration does not touch that policy.
--
-- Deliberately NOT created: a `FOR ALL TO authenticated USING (true)` policy.
-- `authenticated` is any signed-in end user of this app. Such a policy would
-- let any account read and modify every other traveller's row, which is the
-- exposure this migration exists to close. The API never queries as
-- `authenticated`, so nothing needs it.

/* ------------------------------------------- 1. enable RLS everywhere ---- */

do $$
declare
  t record;
begin
  for t in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'          -- ordinary tables only, not views
      and not c.relrowsecurity     -- skip the ones already protected
  loop
    execute format('alter table public.%I enable row level security', t.relname);
    raise notice 'RLS enabled on public.%', t.relname;
  end loop;
end $$;

/* ------------------------------------ 2. explicit service_role policies -- */

-- `service_role` bypasses RLS, so these are belt and braces: they keep the
-- API working if that attribute is ever removed from the role, and they make
-- the intended access path visible in the policy list.
do $$
declare
  t record;
begin
  for t in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
  loop
    execute format('drop policy if exists service_role_all on public.%I', t.relname);
    execute format(
      'create policy service_role_all on public.%I for all to service_role using (true) with check (true)',
      t.relname
    );
  end loop;
end $$;

/* ------------------------------------------------------- 3. verify ------ */

-- Any row returned here is a table still exposed; the migration fails loudly
-- rather than reporting success while a table is left open.
do $$
declare
  unprotected text;
begin
  select string_agg(c.relname, ', ')
  into unprotected
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;

  if unprotected is not null then
    raise exception 'RLS still disabled on: %', unprotected;
  end if;

  raise notice 'All public tables have row level security enabled.';
end $$;
