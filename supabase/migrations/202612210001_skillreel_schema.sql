-- =============================================================================
-- SkillReel — Complete Marketplace & BYOK Script Studio Schema
-- Tables, indexes, triggers, helper functions, and strict Row Level Security.
-- Note: Uses `create table if not exists` so it applies cleanly alongside or
-- independently of earlier repository migrations.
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

-- Helper: check if the current auth user has an active admin role
create or replace function public.is_admin()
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

-- -----------------------------------------------------------------------------
-- 1. Profiles & Creator Profiles
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text,
  bio text,
  avatar_url text,
  role text not null default 'user'
    check (role in ('user', 'creator', 'admin', 'super_admin')),
  status text not null default 'active'
    check (status in ('active', 'suspended', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.creator_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  display_name text not null,
  handle text unique not null,
  bio text,
  website_url text,
  stripe_connect_account_id text,
  stripe_connect_onboarded boolean not null default false,
  revenue_share_percent integer not null default 75 check (revenue_share_percent between 0 and 100),
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. Categories & Tags
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. Skills & Immutable Versions
-- -----------------------------------------------------------------------------
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  tagline text not null,
  description text not null,
  category_id uuid references public.categories(id) on delete set null,
  creator_id uuid references public.profiles(id) on delete set null,
  difficulty text not null default 'intermediate'
    check (difficulty in ('beginner', 'intermediate', 'advanced')),
  is_premium boolean not null default true,
  is_featured boolean not null default false,
  price_cents integer not null default 0 check (price_cents >= 0),
  pack_slug text,
  status text not null default 'draft'
    check (status in ('draft', 'pending_review', 'approved', 'rejected', 'quarantined', 'archived')),
  compatible_agents text[] not null default array['claude-code','antigravity','cursor','codex','generic'],
  tools_required text[] not null default '{}',
  external_apis_note text,
  has_paid_external_apis boolean not null default false,
  accent_color text default '#F97316',
  preview_video_url text,
  cover_image_url text,
  script_template text not null,
  script_rules text not null,
  style_analysis jsonb not null default '{}'::jsonb,
  prompt_templates jsonb not null default '{}'::jsonb,
  tool_setup jsonb not null default '[]'::jsonb,
  editing_rules jsonb not null default '[]'::jsonb,
  asset_checklist text[] not null default '{}',
  quality_checklist text[] not null default '{}',
  example_input text,
  example_output text,
  skill_md text not null,
  current_version text not null default '1.0.0',
  downloads_count integer not null default 0,
  rating_sum integer not null default 0,
  rating_count integer not null default 0,
  is_seed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.skill_versions (
  id uuid primary key default gen_random_uuid(),
  skill_id uuid not null references public.skills(id) on delete cascade,
  version text not null,
  changelog text not null,
  storage_key text,
  sha256_checksum text,
  size_bytes bigint,
  file_count integer,
  scan_status text not null default 'pending'
    check (scan_status in ('pending', 'passed', 'warning', 'quarantined', 'rejected')),
  executable_files text[] not null default '{}',
  skill_md text not null,
  script_template text not null,
  script_rules text not null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (skill_id, version)
);

create table if not exists public.skill_tags (
  skill_id uuid not null references public.skills(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (skill_id, tag_id)
);

-- -----------------------------------------------------------------------------
-- 4. Engagement: Downloads, Reviews, Favorites, Feature Votes, Reports
-- -----------------------------------------------------------------------------
create table if not exists public.downloads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  skill_id uuid not null references public.skills(id) on delete cascade,
  skill_version text not null,
  agent_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  skill_id uuid not null references public.skills(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  title text,
  body text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (skill_id, user_id)
);

create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_id uuid not null references public.skills(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, skill_id)
);

create table if not exists public.feature_votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  style_slug text not null,
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, style_slug)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  skill_id uuid references public.skills(id) on delete set null,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolution_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. Monetization: Subscriptions & One-Time Purchases
-- -----------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  plan text not null check (plan in ('pro_monthly', 'pro_yearly')),
  status text not null default 'incomplete'
    check (status in ('incomplete', 'trialing', 'active', 'past_due', 'canceled', 'unpaid')),
  grace_period_ends_at timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  stripe_session_id text unique,
  stripe_payment_intent_id text,
  item_type text not null check (item_type in ('pack', 'skill')),
  item_slug text not null,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'usd',
  status text not null default 'completed' check (status in ('completed', 'refunded')),
  creator_payout_cents integer not null default 0,
  platform_fee_cents integer not null default 0,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. Script Studio: Scripts, Script Versions & BYOK AI Settings
-- -----------------------------------------------------------------------------
create table if not exists public.scripts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  skill_slug text not null,
  title text not null,
  topic text not null,
  target_length text not null default '60s',
  tone text not null default 'Engaging',
  language text not null default 'English',
  audience text,
  reference_notes text,
  content_markdown text not null,
  scenes jsonb not null default '[]'::jsonb,
  hook text,
  cta text,
  provider_used text,
  model_used text,
  estimated_tokens integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.script_versions (
  id uuid primary key default gen_random_uuid(),
  script_id uuid not null references public.scripts(id) on delete cascade,
  version_number integer not null,
  content_markdown text not null,
  scenes jsonb not null default '[]'::jsonb,
  change_note text,
  created_at timestamptz not null default now(),
  unique (script_id, version_number)
);

-- Optional cross-device sync for BYOK keys (OFF by default!).
-- Browser-only encrypted storage never touches this table.
create table if not exists public.user_ai_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  provider text not null default 'anthropic'
    check (provider in ('anthropic', 'openai', 'gemini', 'openrouter', 'custom')),
  model text not null default '',
  custom_base_url text,
  sync_enabled boolean not null default false,
  encrypted_api_key text,
  key_preview text,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 7. System: Audit Logs & Webhook Events
-- -----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null unique,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------
create index if not exists idx_skills_status on public.skills(status);
create index if not exists idx_skills_category on public.skills(category_id);
create index if not exists idx_skills_creator on public.skills(creator_id);
create index if not exists idx_skills_featured on public.skills(is_featured) where is_featured = true;
create index if not exists idx_downloads_skill on public.downloads(skill_id);
create index if not exists idx_downloads_user on public.downloads(user_id);
create index if not exists idx_reviews_skill on public.reviews(skill_id);
create index if not exists idx_scripts_user on public.scripts(user_id);
create index if not exists idx_scripts_skill on public.scripts(skill_slug);
create index if not exists idx_subscriptions_user on public.subscriptions(user_id);
create index if not exists idx_purchases_user on public.purchases(user_id);

-- -----------------------------------------------------------------------------
-- Updated-at triggers
-- -----------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles','creator_profiles','skills','reviews','reports','subscriptions','scripts','user_ai_settings'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', tbl, tbl);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()', tbl, tbl);
  end loop;
end $$;

-- Protect privileged profile columns from self-escalation
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
as $$
begin
  if current_setting('role', true) <> 'service_role' and not public.is_admin() then
    new.role := old.role;
    new.status := old.status;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profiles on public.profiles;
create trigger trg_protect_profiles
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Row Level Security (Enabled on EVERY table)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.creator_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.skills enable row level security;
alter table public.skill_versions enable row level security;
alter table public.skill_tags enable row level security;
alter table public.downloads enable row level security;
alter table public.reviews enable row level security;
alter table public.favorites enable row level security;
alter table public.feature_votes enable row level security;
alter table public.reports enable row level security;
alter table public.subscriptions enable row level security;
alter table public.purchases enable row level security;
alter table public.scripts enable row level security;
alter table public.script_versions enable row level security;
alter table public.user_ai_settings enable row level security;
alter table public.audit_logs enable row level security;
alter table public.webhook_events enable row level security;

-- Profiles
create policy "Public read active profiles" on public.profiles for select using (status = 'active' or id = auth.uid() or public.is_admin());
create policy "Users update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Creator profiles
create policy "Public read creator profiles" on public.creator_profiles for select using (true);
create policy "Users manage own creator profile" on public.creator_profiles for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Categories & Tags (public read, admin write)
create policy "Public read categories" on public.categories for select using (true);
create policy "Admins manage categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "Public read tags" on public.tags for select using (true);
create policy "Admins manage tags" on public.tags for all using (public.is_admin()) with check (public.is_admin());
create policy "Public read skill_tags" on public.skill_tags for select using (true);
create policy "Admins manage skill_tags" on public.skill_tags for all using (public.is_admin()) with check (public.is_admin());

-- Skills
create policy "Public read approved skills" on public.skills for select using (status = 'approved' or creator_id = auth.uid() or public.is_admin());
create policy "Creators insert own skills" on public.skills for insert with check (creator_id = auth.uid() and status in ('draft', 'pending_review'));
create policy "Creators update own draft/rejected skills" on public.skills for update using ((creator_id = auth.uid() and status in ('draft', 'rejected')) or public.is_admin()) with check ((creator_id = auth.uid() and status in ('draft', 'pending_review', 'rejected')) or public.is_admin());
create policy "Admins delete skills" on public.skills for delete using (public.is_admin());

-- Skill versions
create policy "Public read published versions" on public.skill_versions for select using (exists (select 1 from public.skills s where s.id = skill_id and (s.status = 'approved' or s.creator_id = auth.uid() or public.is_admin())));
create policy "Creators add versions to own skills" on public.skill_versions for insert with check (exists (select 1 from public.skills s where s.id = skill_id and s.creator_id = auth.uid()) or public.is_admin());

-- Downloads (insert via server route; users read own)
create policy "Users read own downloads" on public.downloads for select using (user_id = auth.uid() or public.is_admin());
create policy "Creators read downloads for own skills" on public.downloads for select using (exists (select 1 from public.skills s where s.id = skill_id and s.creator_id = auth.uid()));

-- Reviews
create policy "Public read reviews" on public.reviews for select using (true);
create policy "Users manage own reviews" on public.reviews for insert with check (user_id = auth.uid());
create policy "Users update own reviews" on public.reviews for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users delete own reviews" on public.reviews for delete using (user_id = auth.uid() or public.is_admin());

-- Favorites & Votes
create policy "Users manage own favorites" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Public read feature votes" on public.feature_votes for select using (true);
create policy "Users manage own feature votes" on public.feature_votes for insert with check (user_id = auth.uid());
create policy "Users delete own feature votes" on public.feature_votes for delete using (user_id = auth.uid());

-- Reports
create policy "Users submit reports" on public.reports for insert with check (auth.uid() = reporter_id or reporter_id is null);
create policy "Admins manage reports" on public.reports for all using (public.is_admin()) with check (public.is_admin());

-- Subscriptions & Purchases (read-only for owner; mutated only by service_role webhooks)
create policy "Users read own subscriptions" on public.subscriptions for select using (user_id = auth.uid() or public.is_admin());
create policy "Users read own purchases" on public.purchases for select using (user_id = auth.uid() or public.is_admin());

-- Scripts & Script Versions
create policy "Users manage own scripts" on public.scripts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users manage own script versions" on public.script_versions for all using (exists (select 1 from public.scripts s where s.id = script_id and s.user_id = auth.uid())) with check (exists (select 1 from public.scripts s where s.id = script_id and s.user_id = auth.uid()));

-- User AI Settings (strict owner-only; never readable by other users)
create policy "Users manage own ai settings" on public.user_ai_settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Audit logs & Webhook events (admin read; service_role insert)
create policy "Admins read audit logs" on public.audit_logs for select using (public.is_admin());
create policy "Admins read webhook events" on public.webhook_events for select using (public.is_admin());
