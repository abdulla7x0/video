# AI Video Studio — Internal API Specification

Base path: `/api/v1`

## Implemented (Phases 1–3)
| Endpoint | Method | Status | Purpose |
| --- | --- | --- | --- |
| `/api/v1/health` | `GET` | Live | Returns service status and environment integration readiness flags (no secret values exposed). |
| `/api/v1/auth/signout` | `POST` | Live (requires Supabase) | Signs out current Supabase session. |
| `/api/v1/profile` | `GET`, `PATCH` | Live (requires Supabase) | Read/update authenticated user's safe profile fields (`full_name`, `username`). |
| `/api/v1/projects` | `GET`, `POST` | Live (requires Supabase) | List and create user-owned projects with Zod validation + RLS. |
| `/api/v1/projects/:id` | `GET`, `PATCH`, `DELETE` | Live (requires Supabase) | Read, update, delete a single user-owned project (UUID validated + ownership check). |
| `/auth/callback` | `GET` | Live (requires Supabase) | Exchanges PKCE auth code for session with open-redirect protection. |
| `/api/v1/references` | `GET` | Live (requires Supabase) | Lists user-owned reference assets with short-lived signed URLs when R2 is configured. |
| `/api/v1/references/upload` | `POST` | Live (requires Supabase + R2) | Validates rights, MIME, size, and issues private presigned R2 `PUT` URL. |
| `/api/v1/references/:id/complete` | `POST` | Live (requires Supabase + R2) | Verifies uploaded object size and magic-byte header signature before marking `ready`. |
| `/api/v1/references/url` | `POST` | Live (requires Supabase) | SSRF-safe & platform-policy URL validation (never scrapes YouTube/TikTok). |
| `/api/v1/references/:id` | `DELETE` | Live (requires Supabase) | Deletes reference asset from R2 (if configured) and database. |
| `/api/v1/references/:id/analyze` | `POST` | Live (requires Supabase + R2 + Gemini) | Runs Reference Analyzer Agent on image or worker-sampled video frames and saves `style_profiles`. |
| `/api/v1/projects/:id/plan` | `POST` | Live (requires Supabase + Gemini) | Runs Creative Director → Scriptwriter → Storyboard and persists versioned scripts, storyboards, and scenes. |
| `/api/v1/projects/:id/intelligence` | `GET` | Live (requires Supabase) | Reads saved style profiles, versioned scripts, storyboards, and scenes for a project. |
| `/api/v1/providers/models` | `GET` | Live | Returns configured provider flags (no secrets) and `ModelCapabilityRegistry` catalog. |
| `/api/v1/providers/voices` | `GET` | Live (requires ElevenLabs) | Lists real TTS voices from ElevenLabs API. |
| `/api/v1/generation/estimate` | `POST` | Live | Validates settings against model capabilities and estimates cost + required credits. |
| `/api/v1/generation` | `POST` | Live (requires Supabase + Inngest) | Atomically reserves credits, creates job, enqueues durable Inngest workflow, returns `202`. |
| `/api/v1/generation/:id` | `GET` | Live (requires Supabase) | Returns actual job state, stage, and per-scene status. |
| `/api/v1/generation/:id/cancel` | `POST` | Live (requires Supabase) | Cancels queued provider tasks where supported and refunds unused reserved credits. |
| `/api/v1/scenes/:id/regenerate` | `POST` | Live (requires Supabase + Inngest) | Retries a single scene without restarting the project. |
| `/api/v1/webhooks/fal` | `POST` | Live (requires Supabase + `WEBHOOK_SECRET`) | HMAC-verified, idempotent fal.ai callback copying finished clips into private R2. |
| `/api/inngest` | `GET`, `POST`, `PUT` | Live | Durable Inngest workflow serve endpoint. |
| `/api/v1/exports` | `GET` | Live (requires Supabase) | Lists completed user exports with short-lived signed R2 download URLs. |
| `/api/v1/exports/:id` | `GET` | Live (requires Supabase) | Returns single export metadata and signed download URL (owner only). |
| `/api/v1/billing` | `GET` | Live (requires Supabase) | Returns user wallet balance, subscription, ledger, active plans, and credit packs. |
| `/api/v1/billing/checkout` | `POST` | Live (requires Supabase + Stripe) | Creates Checkout session using server-authoritative prices/credits only. |
| `/api/v1/billing/portal` | `POST` | Live (requires Supabase + Stripe) | Opens Stripe Billing Portal session. |
| `/api/v1/webhooks/payments` | `POST` | Live (requires Supabase + Stripe) | Signature-verified, idempotent payment webhook allocating credits via atomic RPC. |
| `/api/v1/admin/overview` | `GET` | Admin RBAC (`requireApiAdmin`) | Aggregated user/project/job counts and provider boolean flags (no secrets). |
| `/api/v1/admin/users` | `GET` | Admin RBAC (`requireApiAdmin`) | Lists registered accounts. |
| `/api/v1/admin/users/:id` | `PATCH` | Admin RBAC (`requireApiAdmin`) | Suspends or restores a user (blocks self-suspension) and writes audit log. |
| `/api/v1/admin/credits/adjust` | `POST` | Admin RBAC (`requireApiAdmin`) | Audited credit adjustment via atomic `grant_credits` RPC. |
| `/api/v1/admin/jobs` | `GET` | Admin RBAC (`requireApiAdmin`) | Lists recent generation jobs across users. |
| `/api/v1/admin/audit-logs` | `GET` | Admin RBAC (`requireApiAdmin`) | Lists immutable administrative audit logs. |

## Planned Endpoints (Phases 3–9)
| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/projects` | `GET`, `POST` | List and create projects |
| `/projects/:id` | `GET`, `PATCH`, `DELETE` | Read, update, delete project |
| `/references/upload` | `POST` | Request presigned R2 upload URL |
| `/references/url` | `POST` | Register a permitted reference URL |
| `/references/:id/analyze` | `POST` | Trigger reference style analysis |
| `/generation/estimate` | `POST` | Estimate required credits |
| `/generation` | `POST` | Reserve credits and enqueue generation job |
| `/generation/:id` | `GET` | Check actual job progress and stages |
| `/generation/:id/cancel` | `POST` | Cancel job where supported |
| `/scenes/:id/regenerate` | `POST` | Retry/regenerate a single scene |
| `/exports/:id` | `GET` | Fetch export metadata and signed download URL |
| `/billing/checkout` | `POST` | Create payment checkout session |
| `/billing/portal` | `POST` | Open billing portal |
| `/webhooks/fal` | `POST` | Verified, idempotent AI provider webhook |
| `/webhooks/payments` | `POST` | Verified, idempotent payment webhook |
