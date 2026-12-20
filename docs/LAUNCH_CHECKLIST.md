# Production Launch Gate Checklist (Phases 9–12)

> **Launch Blocker:** Do **not** open paid `$5/mo` Premium subscriptions until every gate below passes against **real cloud accounts and real API keys** (never mock results).

## 1. Database & Auth (Supabase)
- [ ] Apply `supabase/migrations/202612220001_canonical_platform_schema.sql` (21 tables + RLS + explicit `GRANT`/`REVOKE` + atomic credit RPCs).
- [ ] Apply `supabase/migrations/202612230001_add_voxcpm_provider.sql` (VoxCPM2 provider constraint + audio/GPU metadata columns).
- [ ] Apply `supabase/seed_canonical.sql` (8 categories + 10 launch skills).
- [ ] Run `supabase/tests/rls_isolation_test.sql` and confirm **zero cross-user access**.
- [ ] Promote admin account in SQL Editor (`update public.profiles set role = 'super_admin' where id = '<uuid>';`).
- [ ] Enable automated daily database backups and test recovery.

## 2. Storage, Queue & Worker
- [ ] Create **private** Cloudflare R2 bucket (no public read access); configure CORS for uploads and expiring signed downloads.
- [ ] Provision managed Redis (`REDIS_URL`) for BullMQ queues (`video-generation`, `scene-retry`, `audio-synthesis`, `ffmpeg-render`, `temp-cleanup`).
- [ ] Deploy `apps/worker/Dockerfile` with FFmpeg, CPU/memory limits, `WORKER_CONCURRENCY`, and `WORKER_CALLBACK_SECRET`.
- [ ] Verify scheduled temp cleanup (`cleanupExpiredTempFiles`) keeps worker disk bounded.

## 3. Environment Secrets (Server Only)
- [ ] Populate `.env.local` / hosting Secret Manager from `.env.example`.
- [ ] Confirm **zero** user API keys exist in `.env.example` or frontend bundles.
- [ ] Confirm `CREDENTIAL_ENCRYPTION_KEY` is generated securely (32+ random bytes) and backed up safely.

## 4. End-to-End Real Provider Gates
- [ ] Signup, login, logout, session expiry work cleanly.
- [ ] Connect, validate, replace, and revoke real `fal.ai`, `ElevenLabs`, and/or `Google Cloud TTS` keys via `/connections`.
- [ ] Complete **1 real short-form (9:16, 30–60s) video** end-to-end (visuals → TTS → FFmpeg → R2 signed MP4).
- [ ] Complete **1 real long-form (16:9, 5–10m) video** end-to-end (batched scenes → audio ducking → `-14 LUFS` QC → signed MP4).
- [ ] Verify **scene-level retry** recovers a failed scene without regenerating completed scenes.
- [ ] Verify **no silent TTS fallback** when a selected voice provider fails.

## 5. Economics & Billing Gates
- [ ] Measure real worker CPU/RAM seconds, R2 GB-months, and transfer cost per completed short and long video.
- [ ] Lock monthly platform credit allowance for `$5/mo` Premium based on measured cost (never advertise unlimited generation).
- [ ] Verify Stripe (or configured `PaymentProvider`) webhook signature verification, idempotency, credit reservation, reconciliation, and failure refund.
- [ ] Verify regular users get `403` on `/api/v1/admin/*` and all admin financial mutations write to `admin_audit_logs`.
- [ ] Enable error monitoring (`SENTRY_DSN`) with secret redaction confirmed.
