# AI Video Skills Platform — MVP Architecture

## 1. Core Pivot Summary
This repository previously implemented a hosted multi-stage AI video generator (`apps/worker` FFmpeg renderer, Inngest orchestration, fal.ai/ElevenLabs/Gemini generation pipelines, credit wallets, and Stripe billing).

The **new MVP architecture** removes hosted video generation from the critical path and focuses strictly on **skill discovery, validation, versioning, storage, distribution, and moderation**:

```
Users & Creators
       │
       ▼
Next.js App Router (apps/web)
  ├─ Public Marketplace (Home, Explore, /skills/[slug], Video Styles, How It Works)
  ├─ User / Creator / Admin Dashboards (SSR + server-side RBAC)
  └─ Secure Route Handlers (/api/v1/*)
       │
       ├──► Supabase Auth + PostgreSQL + RLS (metadata, versions, submissions, audit logs)
       └──► Private Object Storage (Cloudflare R2 or Supabase Storage private bucket)
               ├─ skill-packages/  (private, version-immutable ZIPs, signed download URLs)
               └─ skill-media/     (validated covers, screenshots, preview clips)

User's Computer (Execution Happens Here — NOT on Platform Servers)
  └─ Google Antigravity / Claude Code / Compatible AI Agent loads downloaded skill package
```

## 2. Monorepo Packages
### Retained & Core
- `apps/web` — Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui conventions, SSR auth, security headers.
- `packages/skill-spec` — *(New in Phase 1)* Canonical skill manifest types, 7 initial categories, agent compatibility adapters, safe-package validation rules, and Zod schemas.
- `packages/database` — Canonical table constants & row types (to be migrated to marketplace schema in Phase 3).
- `packages/shared-types` — Shared platform contracts.
- `packages/validation` — Environment & general input validation (Zod).
- `packages/studio-config` — Existing visual style presets (source material for the Video Styles Library in Phase 2).

### Legacy Video-Generator Code (Scheduled for Pruning / Archival after User Sign-off)
- `apps/worker` — FFmpeg Docker rendering worker & `docker-compose.yml`
- `packages/ai-orchestrator` — Inngest 10-stage generation pipeline
- `packages/ai-providers` — fal.ai / ElevenLabs / Gemini generation adapters
- `packages/video-engine` — FFmpeg command builders & SRT generators
- `packages/billing` — Per-video credit cost formulas & Stripe checkout coupling
- `apps/web/app/api/inngest/`, `generation/`, `exports/`, `scenes/`, `providers/`, `references/`, `billing/`, `webhooks/fal/`, `webhooks/payments/`
- Uncommitted BYOK files (`api-keys/`, `user_api_keys` migration)

> **Why not deleted in Phase 1?** Existing uncommitted working-tree changes are preserved until explicitly confirmed before pruning.

## 3. Future Extension Point (Post-MVP)
A future hosted skill-execution workspace can be introduced as an isolated service (`apps/runner` or external sandbox) subscribing to a new `execution_runs` table—without modifying marketplace discovery, versioning, storage, or agent adapters.
