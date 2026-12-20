# AI Video Studio — Production Deployment Guide (Phase 12)

This guide covers deploying **AI Video Studio** cleanly to production. All 12 phases of code and infrastructure configuration are in place; live cloud provisioning and final end-to-end smoke testing with real provider keys remain manual steps.

## 1. Runtime Architecture
| Component | Source | Recommended Host | Purpose |
| --- | --- | --- | --- |
| Web app & APIs | `apps/web` | Vercel / Node container | Next.js App Router, auth SSR, `/api/v1/*`, `/api/inngest` |
| Rendering worker | `apps/worker/Dockerfile` | Container host (Fly.io / Railway / Cloud Run / ECS) | Dedicated FFmpeg assembly & frame extraction |
| Database & Auth | `supabase/migrations/` | Supabase | PostgreSQL, Auth, Row Level Security, atomic credit RPCs |
| Object Storage | Private bucket | Cloudflare R2 | Reference uploads, clips, audio, thumbnails, final MP4 exports |
| Durable Jobs | `/api/inngest` | Inngest Cloud | Durable async pipeline execution & retries |
| Payments | Stripe adapter | Stripe (or substitute `PaymentProvider`) | Subscriptions, credit packs, webhooks |
| Monitoring | `SENTRY_DSN` | Sentry | Error tracking & alerting |

## 2. Database Setup (Supabase)
1. Create a production Supabase project.
2. Apply migrations in order via Supabase CLI or SQL Editor:
   - `supabase/migrations/202612200001_initial_schema.sql`
   - `supabase/migrations/202612200002_references_enhancements.sql`
3. Apply `supabase/seed.sql` to register all 7 studios (`is_active = false` initially) and proposed plans.
4. Enable automated daily database backups / point-in-time recovery.
5. Configure Auth redirect URLs: `https://<your-domain>/auth/callback`.
6. Create your admin user and promote in SQL Editor:
   ```sql
   update public.profiles set role = 'super_admin' where id = '<admin-auth-user-uuid>';
   ```

## 3. Private Storage Setup (Cloudflare R2)
1. Create a **private** R2 bucket (do NOT enable public bucket access).
2. Configure CORS to allow browser `PUT` uploads from `https://<your-domain>`.
3. Add lifecycle retention rules for temporary clips/abandoned pending uploads.

## 4. Environment Variables (Secret Manager)
Configure every required key from `.env.example` in your hosting secret manager (never commit `.env` or `.env.local`):
- **App**: `NEXT_PUBLIC_APP_URL`, `NODE_ENV=production`
- **Supabase**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`
- **AI Providers**: `GEMINI_API_KEY`, `GEMINI_TEXT_MODEL`, `FAL_KEY`, `ELEVENLABS_API_KEY`
- **R2**: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT`
- **Inngest**: `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`
- **Payments**: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- **Security**: `APP_ENCRYPTION_KEY`, `WEBHOOK_SECRET`
- **Monitoring**: `SENTRY_DSN`

## 5. Webhook Endpoints
Register these HTTPS endpoints after domain + SSL are active:
- **Inngest**: `https://<your-domain>/api/inngest`
- **fal.ai**: `https://<your-domain>/api/v1/webhooks/fal` (HMAC-SHA256 using `WEBHOOK_SECRET`)
- **Payments (Stripe)**: `https://<your-domain>/api/v1/webhooks/payments` (verified using `STRIPE_WEBHOOK_SECRET`)

## 6. Worker Container Deployment
Build and run the dedicated FFmpeg rendering worker:
```bash
docker compose build worker
docker compose up -d worker
```
For production scaling, deploy the image built from `apps/worker/Dockerfile` to a container platform with sufficient CPU/RAM/tmp disk for FFmpeg normalization.

## 7. Pre-Launch Verification Checklist
- [ ] All CI checks green (`.github/workflows/ci.yml`).
- [ ] Two-account Supabase RLS test passed (zero cross-user access).
- [ ] Direct R2 upload + magic-byte rejection test passed.
- [ ] Gemini analysis + script + storyboard run succeeds with real `GEMINI_API_KEY`.
- [ ] One real video generated end-to-end (fal.ai → R2 copy → ElevenLabs TTS → FFmpeg worker → signed MP4 download).
- [ ] Credit reservation, failure refund, and Stripe sandbox webhook idempotency verified.
- [ ] Admin RBAC verified (regular user receives `403` on `/api/v1/admin/*`).
- [ ] Final legal review completed for `/terms` and `/privacy`.
- [ ] Sentry alerts, provider budget caps, and Redis-backed rate limiting enabled for multi-instance scale.
- [ ] Only mark a studio `is_active = true` / `operational: true` after its real end-to-end workflow passes testing.
