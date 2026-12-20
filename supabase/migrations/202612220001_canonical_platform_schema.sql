-- =============================================================================
-- AI Video Skills Platform — Phase 3 Canonical Production Schema (21 Tables)
-- Enforces:
--   - Explicit GRANT / REVOKE + Row Level Security on every exposed table
--   - Atomic FOR UPDATE, idempotent, service_role-only credit RPCs
--   - Immutable credit_ledger (no UPDATE/DELETE by clients)
--   - Separate provider_usage table (never conflated with platform credits)
--   - Server-only encrypted credentials in user_provider_connections
--   - Exact pinned skill_version_id on every project & generation_job
-- =============================================================================

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Helper: check if current authenticated user is an active admin
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and status = 'active'
      and role in ('admin', 'super_admin')
  );
$$;

-- =============================================================================
-- 1. PROFILES
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'user'
    check (role in ('user', 'admin', 'super_admin')),
  status text not null default 'active'
    check (status in ('active', 'suspended', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 2. SKILL_CATEGORIES
-- =============================================================================
create table if not exists public.skill_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 3. SKILLS
-- =============================================================================
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  category_id uuid references public.skill_categories(id) on delete set null,
  format text not null check (format in ('short_form', 'long_form')),
  aspect_ratio text not null check (aspect_ratio in ('9:16', '16:9', '1:1')),
  supported_durations text[] not null default '{}',
  access_level text not null default 'free' check (access_level in ('free', 'premium')),
  status text not null default 'draft'
    check (status in ('draft', 'pending_review', 'published', 'disabled', 'archived')),
  tagline text not null,
  description text not null,
  current_version_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 4. SKILL_VERSIONS
-- =============================================================================
create table if not exists public.skill_versions (
  id uuid primary key default gen_random_uuid(),
  skill_id uuid not null references public.skills(id) on delete cascade,
  version text not null,
  package_path text,
  manifest jsonb not null default '{}'::jsonb,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (skill_id, version)
);

-- =============================================================================
-- 5. SKILL_MEDIA
-- =============================================================================
create table if not exists public.skill_media (
  id uuid primary key default gen_random_uuid(),
  skill_id uuid not null references public.skills(id) on delete cascade,
  media_path text not null,
  media_type text not null check (media_type in ('preview_video', 'cover_image', 'screenshot', 'example_output')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 6. SKILL_REQUIREMENTS
-- =============================================================================
create table if not exists public.skill_requirements (
  id uuid primary key default gen_random_uuid(),
  skill_version_id uuid not null references public.skill_versions(id) on delete cascade,
  provider text not null,
  capability text not null check (capability in ('llm', 'image', 'video', 'tts', 'music', 'sfx')),
  required boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 7. USER_SKILL_FAVORITES
-- =============================================================================
create table if not exists public.user_skill_favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);

-- =============================================================================
-- 8. USER_PROVIDER_CONNECTIONS (Server-side encrypted credentials ONLY)
-- =============================================================================
create table if not exists public.user_provider_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('fal', 'elevenlabs', 'google_tts', 'openai_tts', 'llm')),
  encrypted_credentials text not null,
  key_preview text not null,
  status text not null default 'unverified'
    check (status in ('unverified', 'connected', 'invalid', 'revoked')),
  capabilities jsonb not null default '{}'::jsonb,
  last_validated_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

-- Safe view excluding encrypted_credentials for client queries
create or replace view public.user_provider_connections_safe
with (security_invoker = true) as
select
  id,
  user_id,
  provider,
  key_preview,
  status,
  capabilities,
  last_validated_at,
  last_error,
  created_at,
  updated_at
from public.user_provider_connections;

-- =============================================================================
-- 9. PROJECTS (Always references a pinned skill_version_id)
-- =============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete restrict,
  skill_version_id uuid not null references public.skill_versions(id) on delete restrict,
  title text not null check (char_length(title) between 1 and 160),
  topic text not null check (char_length(topic) between 1 and 4000),
  format text not null check (format in ('short_form', 'long_form')),
  duration_seconds integer not null check (duration_seconds between 15 and 1800),
  settings jsonb not null default '{}'::jsonb,
  status text not null default 'draft'
    check (status in ('draft', 'queued', 'processing', 'completed', 'failed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 10. ASSETS (Private R2 storage references)
-- =============================================================================
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  asset_type text not null check (asset_type in ('image', 'video_clip', 'audio_narration', 'audio_music', 'audio_sfx', 'subtitle', 'final_mp4', 'thumbnail')),
  storage_path text not null,
  mime_type text not null,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  is_temp boolean not null default false,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 11. PROJECT_SCENES
-- =============================================================================
create table if not exists public.project_scenes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  scene_number integer not null check (scene_number >= 1),
  chapter_title text,
  script text not null,
  visual_prompt text not null,
  camera_notes text,
  on_screen_text text,
  duration_seconds numeric(8,2) not null check (duration_seconds > 0),
  status text not null default 'pending'
    check (status in ('pending', 'generating', 'ready', 'failed')),
  asset_id uuid references public.assets(id) on delete set null,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, scene_number)
);

-- =============================================================================
-- 12. GENERATION_JOBS (13 explicit lifecycle states)
-- =============================================================================
create table if not exists public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_version_id uuid not null references public.skill_versions(id) on delete restrict,
  settings_snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (
    status in (
      'draft',
      'validating',
      'queued',
      'researching',
      'scriptwriting',
      'storyboarding',
      'generating_assets',
      'generating_audio',
      'rendering',
      'quality_check',
      'completed',
      'failed',
      'cancelled'
    )
  ),
  progress integer not null default 0 check (progress between 0 and 100),
  estimated_platform_credits bigint not null default 0 check (estimated_platform_credits >= 0),
  actual_platform_credits bigint not null default 0 check (actual_platform_credits >= 0),
  idempotency_key text unique,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

-- =============================================================================
-- 13. JOB_STEPS (Per-step observability & retry telemetry)
-- =============================================================================
create table if not exists public.job_steps (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.generation_jobs(id) on delete cascade,
  step_type text not null,
  attempt_number integer not null default 1 check (attempt_number >= 1),
  status text not null default 'pending'
    check (status in ('pending', 'running', 'completed', 'failed', 'skipped', 'cancelled')),
  provider text,
  model text,
  external_request_id text,
  estimated_usage jsonb not null default '{}'::jsonb,
  actual_usage jsonb not null default '{}'::jsonb,
  error_category text,
  output jsonb not null default '{}'::jsonb,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 14. AUDIO_TRACKS (Separate narration / music / sfx stems)
-- =============================================================================
create table if not exists public.audio_tracks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  track_type text not null check (track_type in ('narration', 'music', 'sfx')),
  segment_number integer not null default 1 check (segment_number >= 1),
  provider text not null,
  voice_id text,
  asset_id uuid references public.assets(id) on delete set null,
  duration_seconds numeric(8,2),
  loudness_lufs numeric(6,2),
  status text not null default 'pending'
    check (status in ('pending', 'generating', 'ready', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 15. SUBSCRIPTIONS
-- =============================================================================
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null default 'stripe',
  external_subscription_id text unique,
  plan text not null check (plan in ('free', 'premium_monthly', 'premium_yearly')),
  status text not null default 'incomplete'
    check (status in ('incomplete', 'trialing', 'active', 'past_due', 'canceled', 'unpaid')),
  period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 16. CREDIT_WALLETS (Cached balance — mutated ONLY via service_role RPCs)
-- =============================================================================
create table if not exists public.credit_wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- 17. CREDIT_LEDGER (Immutable append-only history)
-- =============================================================================
create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount bigint not null check (amount <> 0),
  reason text not null check (
    reason in (
      'starter_grant',
      'subscription_grant',
      'credit_purchase',
      'job_reservation',
      'job_reconciliation_refund',
      'job_failure_refund',
      'admin_adjustment'
    )
  ),
  reference_id uuid,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 18. PROVIDER_USAGE (Tracked SEPARATELY from platform credits)
-- =============================================================================
create table if not exists public.provider_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  job_id uuid references public.generation_jobs(id) on delete set null,
  provider text not null,
  model text,
  usage_units numeric(14,4) not null default 0 check (usage_units >= 0),
  unit_type text not null default 'units',
  estimated_cost_usd numeric(12,6),
  actual_cost_usd numeric(12,6),
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 19. PAYMENTS
-- =============================================================================
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null default 'stripe',
  external_id text unique not null,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'usd',
  status text not null check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 20. WEBHOOK_EVENTS (Idempotency guard)
-- =============================================================================
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null unique,
  event_type text not null,
  processed_at timestamptz not null default now()
);

-- =============================================================================
-- 21. ADMIN_AUDIT_LOGS (Append-only)
-- =============================================================================
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- INDEXES
-- =============================================================================
create index if not exists idx_skills_status_format on public.skills(status, format);
create index if not exists idx_skill_versions_skill on public.skill_versions(skill_id);
create index if not exists idx_projects_user on public.projects(user_id);
create index if not exists idx_project_scenes_project on public.project_scenes(project_id);
create index if not exists idx_generation_jobs_user_status on public.generation_jobs(user_id, status);
create index if not exists idx_job_steps_job on public.job_steps(job_id);
create index if not exists idx_assets_project on public.assets(project_id);
create index if not exists idx_audio_tracks_project on public.audio_tracks(project_id);
create index if not exists idx_credit_ledger_user on public.credit_ledger(user_id);
create index if not exists idx_provider_usage_user on public.provider_usage(user_id);
create index if not exists idx_payments_user on public.payments(user_id);

-- =============================================================================
-- UPDATED_AT TRIGGERS
-- =============================================================================
do $$
declare tbl text;
begin
  foreach tbl in array array[
    'profiles','skills','user_provider_connections','projects',
    'project_scenes','generation_jobs','audio_tracks','subscriptions'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', tbl, tbl);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()', tbl, tbl);
  end loop;
end $$;

-- Protect privileged profile fields
create or replace function public.protect_profile_role_status()
returns trigger
language plpgsql
as $$
begin
  if current_setting('role', true) <> 'service_role' and not public.is_platform_admin() then
    new.role := old.role;
    new.status := old.status;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profiles_role on public.profiles;
create trigger trg_protect_profiles_role
  before update on public.profiles
  for each row execute function public.protect_profile_role_status();

-- Auto-provision profile + zero-balance credit wallet on signup
create or replace function public.handle_new_platform_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.credit_wallets (user_id, balance)
  values (new.id, 0)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_platform_user();

-- =============================================================================
-- ATOMIC CREDIT RPCS (LOCKED TO service_role ONLY — ROW LOCKED & IDEMPOTENT)
-- =============================================================================
create or replace function public.grant_credits(
  p_user_id uuid,
  p_amount bigint,
  p_reason text,
  p_reference_id uuid,
  p_idempotency_key text
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance bigint;
begin
  if p_amount <= 0 then
    raise exception 'grant amount must be positive';
  end if;

  if exists (select 1 from public.credit_ledger where idempotency_key = p_idempotency_key) then
    select balance into v_balance from public.credit_wallets where user_id = p_user_id;
    return coalesce(v_balance, 0);
  end if;

  insert into public.credit_wallets (user_id, balance)
  values (p_user_id, 0)
  on conflict (user_id) do nothing;

  select balance into v_balance
  from public.credit_wallets
  where user_id = p_user_id
  for update;

  update public.credit_wallets
  set balance = v_balance + p_amount, updated_at = now()
  where user_id = p_user_id
  returning balance into v_balance;

  insert into public.credit_ledger (user_id, amount, reason, reference_id, idempotency_key)
  values (p_user_id, p_amount, p_reason, p_reference_id, p_idempotency_key);

  return v_balance;
end;
$$;

create or replace function public.reserve_credits(
  p_user_id uuid,
  p_amount bigint,
  p_reference_id uuid,
  p_idempotency_key text
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance bigint;
begin
  if p_amount <= 0 then
    raise exception 'reservation amount must be positive';
  end if;

  if exists (select 1 from public.credit_ledger where idempotency_key = p_idempotency_key) then
    select balance into v_balance from public.credit_wallets where user_id = p_user_id;
    return coalesce(v_balance, 0);
  end if;

  select balance into v_balance
  from public.credit_wallets
  where user_id = p_user_id
  for update;

  if v_balance is null or v_balance < p_amount then
    raise exception 'INSUFFICIENT_CREDITS';
  end if;

  update public.credit_wallets
  set balance = v_balance - p_amount, updated_at = now()
  where user_id = p_user_id
  returning balance into v_balance;

  insert into public.credit_ledger (user_id, amount, reason, reference_id, idempotency_key)
  values (p_user_id, -p_amount, 'job_reservation', p_reference_id, p_idempotency_key);

  return v_balance;
end;
$$;

create or replace function public.reconcile_credits(
  p_user_id uuid,
  p_reserved bigint,
  p_actual bigint,
  p_reference_id uuid,
  p_idempotency_key text
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_refund bigint;
begin
  v_refund := p_reserved - p_actual;
  if v_refund > 0 then
    return public.grant_credits(p_user_id, v_refund, 'job_reconciliation_refund', p_reference_id, p_idempotency_key);
  end if;
  return (select balance from public.credit_wallets where user_id = p_user_id);
end;
$$;

create or replace function public.refund_credits(
  p_user_id uuid,
  p_amount bigint,
  p_reason text,
  p_reference_id uuid,
  p_idempotency_key text
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
begin
  return public.grant_credits(p_user_id, p_amount, p_reason, p_reference_id, p_idempotency_key);
end;
$$;

-- Lock RPC execution strictly to service_role
revoke all on function public.grant_credits(uuid, bigint, text, uuid, text) from public, anon, authenticated;
revoke all on function public.reserve_credits(uuid, bigint, uuid, text) from public, anon, authenticated;
revoke all on function public.reconcile_credits(uuid, bigint, bigint, uuid, text) from public, anon, authenticated;
revoke all on function public.refund_credits(uuid, bigint, text, uuid, text) from public, anon, authenticated;

grant execute on function public.grant_credits(uuid, bigint, text, uuid, text) to service_role;
grant execute on function public.reserve_credits(uuid, bigint, uuid, text) to service_role;
grant execute on function public.reconcile_credits(uuid, bigint, bigint, uuid, text) to service_role;
grant execute on function public.refund_credits(uuid, bigint, text, uuid, text) to service_role;

-- =============================================================================
-- EXPLICIT GRANTS & REVOKES (Supabase best practice alongside RLS)
-- =============================================================================
revoke all on public.user_provider_connections from anon, authenticated;
grant select on public.user_provider_connections_safe to authenticated;

revoke insert, update, delete on public.credit_wallets from anon, authenticated;
grant select on public.credit_wallets to authenticated;

revoke insert, update, delete on public.credit_ledger from anon, authenticated;
grant select on public.credit_ledger to authenticated;

revoke insert, update, delete on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;

revoke insert, update, delete on public.payments from anon, authenticated;
grant select on public.payments to authenticated;

revoke all on public.webhook_events from anon, authenticated;
revoke insert, update, delete on public.admin_audit_logs from anon, authenticated;
grant select on public.admin_audit_logs to authenticated;

-- =============================================================================
-- ROW LEVEL SECURITY (Enabled on ALL 21 canonical tables)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.skill_categories enable row level security;
alter table public.skills enable row level security;
alter table public.skill_versions enable row level security;
alter table public.skill_media enable row level security;
alter table public.skill_requirements enable row level security;
alter table public.user_skill_favorites enable row level security;
alter table public.user_provider_connections enable row level security;
alter table public.projects enable row level security;
alter table public.project_scenes enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.job_steps enable row level security;
alter table public.assets enable row level security;
alter table public.audio_tracks enable row level security;
alter table public.subscriptions enable row level security;
alter table public.credit_wallets enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.provider_usage enable row level security;
alter table public.payments enable row level security;
alter table public.webhook_events enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Public catalog policies
create policy "Public read skill_categories" on public.skill_categories for select using (true);
create policy "Admins manage skill_categories" on public.skill_categories for all using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy "Public read published skills" on public.skills for select using (status = 'published' or public.is_platform_admin());
create policy "Admins manage skills" on public.skills for all using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy "Public read published skill_versions" on public.skill_versions for select using (is_published = true or public.is_platform_admin());
create policy "Admins manage skill_versions" on public.skill_versions for all using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy "Public read skill_media" on public.skill_media for select using (true);
create policy "Admins manage skill_media" on public.skill_media for all using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy "Public read skill_requirements" on public.skill_requirements for select using (true);
create policy "Admins manage skill_requirements" on public.skill_requirements for all using (public.is_platform_admin()) with check (public.is_platform_admin());

-- User-isolated policies
create policy "Users read own profile" on public.profiles for select using (id = auth.uid() or public.is_platform_admin());
create policy "Users update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "Users manage own favorites" on public.user_skill_favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "No direct client read encrypted credentials" on public.user_provider_connections for select using (user_id = auth.uid() or public.is_platform_admin());

create policy "Users manage own projects" on public.projects for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users manage own project scenes" on public.project_scenes for all
  using (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid()));

create policy "Users read own generation jobs" on public.generation_jobs for select using (user_id = auth.uid() or public.is_platform_admin());
create policy "Users read own job steps" on public.job_steps for select using (exists (select 1 from public.generation_jobs j where j.id = job_id and (j.user_id = auth.uid() or public.is_platform_admin())));

create policy "Users read own assets" on public.assets for select using (user_id = auth.uid() or public.is_platform_admin());
create policy "Users delete own assets" on public.assets for delete using (user_id = auth.uid());

create policy "Users read own audio tracks" on public.audio_tracks for select using (user_id = auth.uid() or public.is_platform_admin());

create policy "Users read own subscriptions" on public.subscriptions for select using (user_id = auth.uid() or public.is_platform_admin());
create policy "Users read own credit wallet" on public.credit_wallets for select using (user_id = auth.uid() or public.is_platform_admin());
create policy "Users read own credit ledger" on public.credit_ledger for select using (user_id = auth.uid() or public.is_platform_admin());
create policy "Users read own provider usage" on public.provider_usage for select using (user_id = auth.uid() or public.is_platform_admin());
create policy "Users read own payments" on public.payments for select using (user_id = auth.uid() or public.is_platform_admin());

create policy "Admins read audit logs" on public.admin_audit_logs for select using (public.is_platform_admin());
