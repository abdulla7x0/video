-- =============================================================================
-- AI Video Studio — Per-User Encrypted API Keys (BYOK)
-- Stores user-supplied provider API keys encrypted with AES-256-GCM using the
-- server-only APP_ENCRYPTION_KEY. Raw keys are never exposed back to clients.
-- =============================================================================

create table if not exists public.user_api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('gemini', 'elevenlabs', 'fal')),
  encrypted_key text not null,
  key_preview text not null,
  default_model text,
  last_test_status text check (last_test_status in ('connected', 'error')),
  last_test_message text,
  last_tested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

create index if not exists idx_user_api_keys_user_id on public.user_api_keys(user_id);

drop trigger if exists trg_user_api_keys_updated_at on public.user_api_keys;
create trigger trg_user_api_keys_updated_at
  before update on public.user_api_keys
  for each row execute function public.set_updated_at();

alter table public.user_api_keys enable row level security;

drop policy if exists "Users can view own api key metadata" on public.user_api_keys;
create policy "Users can view own api key metadata"
  on public.user_api_keys for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own api keys" on public.user_api_keys;
create policy "Users can insert own api keys"
  on public.user_api_keys for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own api keys" on public.user_api_keys;
create policy "Users can update own api keys"
  on public.user_api_keys for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own api keys" on public.user_api_keys;
create policy "Users can delete own api keys"
  on public.user_api_keys for delete
  using (auth.uid() = user_id);
