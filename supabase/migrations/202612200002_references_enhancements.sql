-- =============================================================================
-- AI Video Studio — Phase 4 Reference Management Enhancements
-- Adds rights confirmation, URL policy status, thumbnails, and frame samples.
-- =============================================================================

alter table public.reference_assets
  add column if not exists rights_confirmed boolean not null default false,
  add column if not exists rights_confirmed_at timestamptz,
  add column if not exists url_policy_status text
    check (
      url_policy_status is null
      or url_policy_status in ('rejected_unsafe', 'requires_upload', 'permitted_direct')
    ),
  add column if not exists thumbnail_storage_key text,
  add column if not exists duration_seconds numeric,
  add column if not exists frame_storage_keys jsonb not null default '[]'::jsonb;

drop policy if exists "reference_assets_update_own_or_admin" on public.reference_assets;
create policy "reference_assets_update_own_or_admin" on public.reference_assets
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
