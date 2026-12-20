-- =============================================================================
-- Incremental Migration: Add VoxCPM2 (openbmb/VoxCPM2) first-class TTS support
--   - Extends user_provider_connections.provider CHECK constraint with 'voxcpm'
--   - Adds audio metadata & GPU usage accounting columns (additive, nullable)
--   - Tracks voice cloning consent verification on audio tracks (no raw audio stored here)
-- =============================================================================

alter table public.user_provider_connections
  drop constraint if exists user_provider_connections_provider_check;

alter table public.user_provider_connections
  add constraint user_provider_connections_provider_check
  check (provider in ('fal', 'elevenlabs', 'google_tts', 'openai_tts', 'voxcpm', 'llm'));

alter table public.audio_tracks
  add column if not exists deployment_mode text
    check (deployment_mode in ('platform_hosted', 'user_owned', 'external_api')),
  add column if not exists model_version text,
  add column if not exists sample_rate_hz integer,
  add column if not exists gpu_seconds numeric(10, 3),
  add column if not exists voice_config jsonb not null default '{}'::jsonb,
  add column if not exists consent_verified boolean not null default false;

alter table public.provider_usage
  add column if not exists deployment_mode text
    check (deployment_mode in ('platform_hosted', 'user_owned', 'external_api')),
  add column if not exists gpu_seconds numeric(10, 3),
  add column if not exists sample_rate_hz integer;
