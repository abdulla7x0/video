-- =============================================================================
-- AI Video Studio — Phase 3 Initial Production Migration
-- Tables, foreign-key indexes, triggers, RLS policies, and atomic credit RPCs.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Helper trigger: keep updated_at current
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Core Tables
-- -----------------------------------------------------------------------------

-- User profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  avatar_url text,
  role text not null default 'user'
    check (role in ('user', 'admin', 'super_admin')),
  status text not null default 'active'
    check (status in ('active', 'suspended', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Plans
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  monthly_price_cents integer not null default 0 check (monthly_price_cents >= 0),
  monthly_credits integer not null default 0 check (monthly_credits >= 0),
  is_active boolean not null default true,
  features jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Subscriptions
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid references public.plans(id) on delete set null,
  provider text,
  provider_subscription_id text unique,
  status text not null default 'pending'
    check (status in ('pending', 'trialing', 'active', 'past_due', 'canceled', 'unpaid')),
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Credit wallets (one row per user; mutated ONLY via atomic server-side RPCs)
create table if not exists public.credit_wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

-- Credit transactions (append-only ledger; mutated ONLY via atomic server-side RPCs)
create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount bigint not null check (amount <> 0),
  type text not null check (
    type in (
      'subscription_grant',
      'credit_purchase',
      'generation_reservation',
      'generation_refund',
      'admin_adjustment'
    )
  ),
  description text,
  reference_id uuid,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);

-- Studios
create table if not exists public.studios (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  config jsonb not null default '{}'::jsonb,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  studio_id uuid references public.studios(id) on delete set null,
  studio_slug text,
  title text not null check (char_length(title) between 1 and 120),
  prompt text not null check (char_length(prompt) between 1 and 4000),
  status text not null default 'draft'
    check (status in ('draft', 'queued', 'processing', 'completed', 'failed', 'cancelled')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Reference assets
create table if not exists public.reference_assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null check (source_type in ('upload', 'url')),
  original_url text,
  storage_key text,
  mime_type text,
  file_size bigint check (file_size is null or file_size >= 0),
  metadata jsonb not null default '{}'::jsonb,
  processing_status text not null default 'pending'
    check (processing_status in ('pending', 'processing', 'ready', 'failed', 'rejected')),
  created_at timestamptz not null default now()
);

-- Style profiles
create table if not exists public.style_profiles (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  analysis jsonb not null,
  created_at timestamptz not null default now()
);

-- Scripts
create table if not exists public.scripts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  version integer not null check (version >= 1),
  content jsonb not null,
  created_at timestamptz not null default now(),
  unique (project_id, version)
);

-- Storyboards
create table if not exists public.storyboards (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  version integer not null check (version >= 1),
  content jsonb not null,
  created_at timestamptz not null default now(),
  unique (project_id, version)
);

-- Scenes
create table if not exists public.scenes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  storyboard_id uuid references public.storyboards(id) on delete cascade,
  scene_number integer not null check (scene_number >= 1),
  prompt text not null,
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  status text not null default 'pending'
    check (status in ('pending', 'generating', 'completed', 'failed', 'retrying')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (project_id, scene_number, storyboard_id)
);

-- Generation jobs
create table if not exists public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  status text not null default 'queued'
    check (
      status in (
        'queued',
        'analyzing',
        'scripting',
        'storyboarding',
        'generating_assets',
        'generating_scenes',
        'generating_audio',
        'assembling',
        'quality_check',
        'completed',
        'retrying',
        'needs_review',
        'cancelled',
        'failed'
      )
    ),
  stage text,
  progress integer not null default 0 check (progress between 0 and 100),
  estimated_credits bigint check (estimated_credits is null or estimated_credits >= 0),
  actual_credits bigint check (actual_credits is null or actual_credits >= 0),
  error_message text,
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

-- Provider tasks (admin / service role only)
create table if not exists public.provider_tasks (
  id uuid primary key default gen_random_uuid(),
  generation_job_id uuid not null references public.generation_jobs(id) on delete cascade,
  provider text not null,
  model_id text not null,
  provider_request_id text,
  status text not null default 'queued',
  input jsonb not null default '{}'::jsonb,
  output jsonb not null default '{}'::jsonb,
  attempts integer not null default 0 check (attempts >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_request_id)
);

-- Media assets
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  scene_id uuid references public.scenes(id) on delete set null,
  asset_type text not null,
  storage_key text not null,
  duration_seconds numeric,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Render jobs
create table if not exists public.render_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  generation_job_id uuid references public.generation_jobs(id) on delete set null,
  status text not null default 'queued'
    check (status in ('queued', 'rendering', 'completed', 'failed', 'cancelled')),
  settings jsonb not null default '{}'::jsonb,
  output_storage_key text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Exports
create table if not exists public.exports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_key text not null,
  format text not null default 'mp4',
  resolution text,
  duration_seconds numeric,
  created_at timestamptz not null default now()
);

-- Webhook idempotency (admin / service role only)
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  processed_at timestamptz,
  payload jsonb,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- Admin audit logs (admin / service role only)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Support tickets
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  subject text not null check (char_length(subject) between 3 and 200),
  body text not null check (char_length(body) between 5 and 5000),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Foreign-key & query indexes
-- -----------------------------------------------------------------------------
create index if not exists idx_subscriptions_user_id on public.subscriptions(user_id);
create index if not exists idx_subscriptions_plan_id on public.subscriptions(plan_id);
create index if not exists idx_credit_transactions_user_created on public.credit_transactions(user_id, created_at desc);
create index if not exists idx_credit_transactions_reference_id on public.credit_transactions(reference_id);
create index if not exists idx_projects_user_updated on public.projects(user_id, updated_at desc);
create index if not exists idx_projects_studio_id on public.projects(studio_id);
create index if not exists idx_reference_assets_project_id on public.reference_assets(project_id);
create index if not exists idx_reference_assets_user_id on public.reference_assets(user_id);
create index if not exists idx_style_profiles_project_id on public.style_profiles(project_id);
create index if not exists idx_style_profiles_user_id on public.style_profiles(user_id);
create index if not exists idx_scripts_project_id on public.scripts(project_id);
create index if not exists idx_storyboards_project_id on public.storyboards(project_id);
create index if not exists idx_scenes_project_id on public.scenes(project_id);
create index if not exists idx_scenes_storyboard_id on public.scenes(storyboard_id);
create index if not exists idx_generation_jobs_user_created on public.generation_jobs(user_id, created_at desc);
create index if not exists idx_generation_jobs_project_id on public.generation_jobs(project_id);
create index if not exists idx_generation_jobs_status on public.generation_jobs(status);
create index if not exists idx_provider_tasks_job_id on public.provider_tasks(generation_job_id);
create index if not exists idx_media_assets_project_id on public.media_assets(project_id);
create index if not exists idx_media_assets_scene_id on public.media_assets(scene_id);
create index if not exists idx_render_jobs_project_id on public.render_jobs(project_id);
create index if not exists idx_render_jobs_generation_job_id on public.render_jobs(generation_job_id);
create index if not exists idx_exports_project_id on public.exports(project_id);
create index if not exists idx_exports_user_created on public.exports(user_id, created_at desc);
create index if not exists idx_admin_audit_logs_admin_id on public.admin_audit_logs(admin_user_id);
create index if not exists idx_support_tickets_user_id on public.support_tickets(user_id);
create index if not exists idx_support_tickets_project_id on public.support_tickets(project_id);

-- -----------------------------------------------------------------------------
-- Updated-at triggers
-- -----------------------------------------------------------------------------
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_subscriptions_updated_at on public.subscriptions;
create trigger trg_subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_studios_updated_at on public.studios;
create trigger trg_studios_updated_at before update on public.studios
  for each row execute function public.set_updated_at();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists trg_generation_jobs_updated_at on public.generation_jobs;
create trigger trg_generation_jobs_updated_at before update on public.generation_jobs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_provider_tasks_updated_at on public.provider_tasks;
create trigger trg_provider_tasks_updated_at before update on public.provider_tasks
  for each row execute function public.set_updated_at();

drop trigger if exists trg_render_jobs_updated_at on public.render_jobs;
create trigger trg_render_jobs_updated_at before update on public.render_jobs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_support_tickets_updated_at on public.support_tickets;
create trigger trg_support_tickets_updated_at before update on public.support_tickets
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Auth bootstrap trigger: auto-create profile + credit wallet on signup
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, role, status)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'avatar_url', '')), ''),
    'user',
    'active'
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
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Security helper: check active admin role without RLS recursion
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('admin', 'super_admin')
      and status = 'active'
  );
$$;

-- Prevent non-admin users from escalating their own role or account status
create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user not in ('service_role', 'postgres') and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only administrators may modify account roles.';
    end if;
    if new.status is distinct from old.status then
      raise exception 'Only administrators may modify account status.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_columns();

-- -----------------------------------------------------------------------------
-- Atomic server-side credit ledger RPCs (service_role ONLY)
-- -----------------------------------------------------------------------------
create or replace function public.reserve_credits(
  p_user_id uuid,
  p_amount bigint,
  p_description text,
  p_reference_id uuid,
  p_idempotency_key text
)
returns table (new_balance bigint, transaction_id uuid, already_processed boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing_tx_id uuid;
  v_current_balance bigint;
  v_new_balance bigint;
  v_tx_id uuid;
begin
  if p_amount <= 0 then
    raise exception 'Credit reservation amount must be positive.';
  end if;
  if p_idempotency_key is null or char_length(trim(p_idempotency_key)) < 8 then
    raise exception 'A valid idempotency key is required.';
  end if;

  select id into v_existing_tx_id
  from public.credit_transactions
  where idempotency_key = p_idempotency_key;

  if v_existing_tx_id is not null then
    select balance into v_current_balance
    from public.credit_wallets
    where user_id = p_user_id;
    return query select coalesce(v_current_balance, 0), v_existing_tx_id, true;
    return;
  end if;

  select balance into v_current_balance
  from public.credit_wallets
  where user_id = p_user_id
  for update;

  if v_current_balance is null then
    raise exception 'Credit wallet not found for user %.', p_user_id;
  end if;
  if v_current_balance < p_amount then
    raise exception 'Insufficient credits: available %, required %.', v_current_balance, p_amount;
  end if;

  v_new_balance := v_current_balance - p_amount;

  update public.credit_wallets
  set balance = v_new_balance, updated_at = now()
  where user_id = p_user_id;

  insert into public.credit_transactions (
    user_id, amount, type, description, reference_id, idempotency_key
  )
  values (
    p_user_id, -p_amount, 'generation_reservation', p_description, p_reference_id, p_idempotency_key
  )
  returning id into v_tx_id;

  return query select v_new_balance, v_tx_id, false;
end;
$$;

create or replace function public.refund_credits(
  p_user_id uuid,
  p_amount bigint,
  p_description text,
  p_reference_id uuid,
  p_idempotency_key text
)
returns table (new_balance bigint, transaction_id uuid, already_processed boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing_tx_id uuid;
  v_current_balance bigint;
  v_new_balance bigint;
  v_tx_id uuid;
begin
  if p_amount <= 0 then
    raise exception 'Refund amount must be positive.';
  end if;
  if p_idempotency_key is null or char_length(trim(p_idempotency_key)) < 8 then
    raise exception 'A valid idempotency key is required.';
  end if;

  select id into v_existing_tx_id
  from public.credit_transactions
  where idempotency_key = p_idempotency_key;

  if v_existing_tx_id is not null then
    select balance into v_current_balance
    from public.credit_wallets
    where user_id = p_user_id;
    return query select coalesce(v_current_balance, 0), v_existing_tx_id, true;
    return;
  end if;

  select balance into v_current_balance
  from public.credit_wallets
  where user_id = p_user_id
  for update;

  if v_current_balance is null then
    raise exception 'Credit wallet not found for user %.', p_user_id;
  end if;

  v_new_balance := v_current_balance + p_amount;

  update public.credit_wallets
  set balance = v_new_balance, updated_at = now()
  where user_id = p_user_id;

  insert into public.credit_transactions (
    user_id, amount, type, description, reference_id, idempotency_key
  )
  values (
    p_user_id, p_amount, 'generation_refund', p_description, p_reference_id, p_idempotency_key
  )
  returning id into v_tx_id;

  return query select v_new_balance, v_tx_id, false;
end;
$$;

create or replace function public.grant_credits(
  p_user_id uuid,
  p_amount bigint,
  p_type text,
  p_description text,
  p_reference_id uuid,
  p_idempotency_key text
)
returns table (new_balance bigint, transaction_id uuid, already_processed boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing_tx_id uuid;
  v_current_balance bigint;
  v_new_balance bigint;
  v_tx_id uuid;
begin
  if p_amount = 0 then
    raise exception 'Credit adjustment cannot be zero.';
  end if;
  if p_type not in ('subscription_grant', 'credit_purchase', 'admin_adjustment') then
    raise exception 'Invalid credit grant type: %.', p_type;
  end if;
  if p_type <> 'admin_adjustment' and p_amount < 0 then
    raise exception 'Only admin_adjustment may be negative.';
  end if;
  if p_idempotency_key is null or char_length(trim(p_idempotency_key)) < 8 then
    raise exception 'A valid idempotency key is required.';
  end if;

  select id into v_existing_tx_id
  from public.credit_transactions
  where idempotency_key = p_idempotency_key;

  if v_existing_tx_id is not null then
    select balance into v_current_balance
    from public.credit_wallets
    where user_id = p_user_id;
    return query select coalesce(v_current_balance, 0), v_existing_tx_id, true;
    return;
  end if;

  select balance into v_current_balance
  from public.credit_wallets
  where user_id = p_user_id
  for update;

  if v_current_balance is null then
    raise exception 'Credit wallet not found for user %.', p_user_id;
  end if;

  v_new_balance := v_current_balance + p_amount;
  if v_new_balance < 0 then
    raise exception 'Credit wallet balance cannot become negative.';
  end if;

  update public.credit_wallets
  set balance = v_new_balance, updated_at = now()
  where user_id = p_user_id;

  insert into public.credit_transactions (
    user_id, amount, type, description, reference_id, idempotency_key
  )
  values (
    p_user_id, p_amount, p_type, p_description, p_reference_id, p_idempotency_key
  )
  returning id into v_tx_id;

  return query select v_new_balance, v_tx_id, false;
end;
$$;

-- Restrict credit RPC execution exclusively to service_role
revoke all on function public.reserve_credits(uuid, bigint, text, uuid, text) from public, anon, authenticated;
revoke all on function public.refund_credits(uuid, bigint, text, uuid, text) from public, anon, authenticated;
revoke all on function public.grant_credits(uuid, bigint, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.reserve_credits(uuid, bigint, text, uuid, text) to service_role;
grant execute on function public.refund_credits(uuid, bigint, text, uuid, text) to service_role;
grant execute on function public.grant_credits(uuid, bigint, text, text, uuid, text) to service_role;

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS) on EVERY table
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.credit_wallets enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.studios enable row level security;
alter table public.projects enable row level security;
alter table public.reference_assets enable row level security;
alter table public.style_profiles enable row level security;
alter table public.scripts enable row level security;
alter table public.storyboards enable row level security;
alter table public.scenes enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.provider_tasks enable row level security;
alter table public.media_assets enable row level security;
alter table public.render_jobs enable row level security;
alter table public.exports enable row level security;
alter table public.webhook_events enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.support_tickets enable row level security;

-- profiles
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- plans (publicly readable active plans; admins manage all)
create policy "plans_select_active_or_admin" on public.plans
  for select using (is_active = true or public.is_admin());
create policy "plans_admin_write" on public.plans
  for all using (public.is_admin()) with check (public.is_admin());

-- subscriptions (user read own; service_role/admin mutate)
create policy "subscriptions_select_own_or_admin" on public.subscriptions
  for select using (user_id = auth.uid() or public.is_admin());
create policy "subscriptions_admin_write" on public.subscriptions
  for all using (public.is_admin()) with check (public.is_admin());

-- credit_wallets (read-only for users; mutations strictly via RPC/service_role)
create policy "credit_wallets_select_own_or_admin" on public.credit_wallets
  for select using (user_id = auth.uid() or public.is_admin());

-- credit_transactions (read-only for users; append-only via RPC/service_role)
create policy "credit_transactions_select_own_or_admin" on public.credit_transactions
  for select using (user_id = auth.uid() or public.is_admin());

-- studios (publicly readable; admins manage)
create policy "studios_select_all" on public.studios
  for select using (true);
create policy "studios_admin_write" on public.studios
  for all using (public.is_admin()) with check (public.is_admin());

-- projects (full CRUD scoped strictly to owner; admins can inspect/manage)
create policy "projects_select_own_or_admin" on public.projects
  for select using (user_id = auth.uid() or public.is_admin());
create policy "projects_insert_own" on public.projects
  for insert with check (user_id = auth.uid());
create policy "projects_update_own_or_admin" on public.projects
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
create policy "projects_delete_own_or_admin" on public.projects
  for delete using (user_id = auth.uid() or public.is_admin());

-- reference_assets
create policy "reference_assets_select_own_or_admin" on public.reference_assets
  for select using (user_id = auth.uid() or public.is_admin());
create policy "reference_assets_insert_own" on public.reference_assets
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );
create policy "reference_assets_delete_own_or_admin" on public.reference_assets
  for delete using (user_id = auth.uid() or public.is_admin());

-- style_profiles
create policy "style_profiles_select_own_or_admin" on public.style_profiles
  for select using (user_id = auth.uid() or public.is_admin());

-- scripts (scoped through project ownership)
create policy "scripts_select_own_or_admin" on public.scripts
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

-- storyboards
create policy "storyboards_select_own_or_admin" on public.storyboards
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

-- scenes
create policy "scenes_select_own_or_admin" on public.scenes
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

-- generation_jobs
create policy "generation_jobs_select_own_or_admin" on public.generation_jobs
  for select using (user_id = auth.uid() or public.is_admin());

-- provider_tasks (admin / service role only)
create policy "provider_tasks_admin_all" on public.provider_tasks
  for all using (public.is_admin()) with check (public.is_admin());

-- media_assets
create policy "media_assets_select_own_or_admin" on public.media_assets
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

-- render_jobs
create policy "render_jobs_select_own_or_admin" on public.render_jobs
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.projects p
      where p.id = project_id and p.user_id = auth.uid()
    )
  );

-- exports
create policy "exports_select_own_or_admin" on public.exports
  for select using (user_id = auth.uid() or public.is_admin());

-- webhook_events (admin / service role only)
create policy "webhook_events_admin_all" on public.webhook_events
  for all using (public.is_admin()) with check (public.is_admin());

-- admin_audit_logs (admin read-only; inserts via service role or admin)
create policy "admin_audit_logs_admin_select" on public.admin_audit_logs
  for select using (public.is_admin());
create policy "admin_audit_logs_admin_insert" on public.admin_audit_logs
  for insert with check (public.is_admin());

-- support_tickets
create policy "support_tickets_select_own_or_admin" on public.support_tickets
  for select using (user_id = auth.uid() or public.is_admin());
create policy "support_tickets_insert_own" on public.support_tickets
  for insert with check (user_id = auth.uid());
create policy "support_tickets_admin_update" on public.support_tickets
  for update using (public.is_admin()) with check (public.is_admin());
