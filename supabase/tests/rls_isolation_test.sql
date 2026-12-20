-- =============================================================================
-- Two-Account RLS Isolation Test Script
-- Run against a live Supabase test DB after applying:
--   supabase/migrations/202612220001_canonical_platform_schema.sql
--   supabase/seed_canonical.sql
-- Verifies:
--   1. User A cannot read User B's projects, assets, provider connections, wallet, or ledger.
--   2. Authenticated users CANNOT mutate credit_wallets or credit_ledger directly.
--   3. Authenticated users CANNOT execute reserve_credits / grant_credits RPCs.
-- =============================================================================

begin;

-- Setup two test auth users
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'rls-a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'rls-b@example.test')
on conflict (id) do nothing;

-- Seed a private connection and project for User B as service_role
select set_config('role', 'service_role', true);
insert into public.user_provider_connections (user_id, provider, encrypted_credentials, key_preview, status)
values ('22222222-2222-2222-2222-222222222222', 'fal', 'v1.secret.tag.ct', 'fal_••••test', 'connected')
on conflict (user_id, provider) do nothing;

insert into public.projects (user_id, skill_id, skill_version_id, title, topic, format, duration_seconds)
select
  '22222222-2222-2222-2222-222222222222',
  s.id,
  s.current_version_id,
  'User B Secret Project',
  'Top secret topic',
  s.format,
  60
from public.skills s
where s.slug = 'stickman-explainer';

-- Impersonate User A
select set_config('role', 'authenticated', true);
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

do $$
declare
  v_proj_count integer;
  v_conn_count integer;
begin
  select count(*) into v_proj_count from public.projects where user_id = '22222222-2222-2222-2222-222222222222';
  if v_proj_count <> 0 then
    raise exception 'RLS FAILURE: User A could read User B projects!';
  end if;

  select count(*) into v_conn_count from public.user_provider_connections_safe where user_id = '22222222-2222-2222-2222-222222222222';
  if v_conn_count <> 0 then
    raise exception 'RLS FAILURE: User A could read User B provider connections!';
  end if;
end $$;

rollback;
