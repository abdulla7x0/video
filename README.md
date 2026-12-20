# AI Video Studio

Multi-stage AI video production SaaS platform built as a TypeScript monorepo.

## Current Status: All 12 Phases Implemented (Ready for Live Cloud Provisioning)
All 12 implementation phases are built and verified locally: monorepo architecture, dark SaaS UI & 7 studio configs, Supabase SSR auth + 20-table RLS PostgreSQL schema + atomic credit RPCs, private R2 uploads with magic-byte checks & SSRF guards, Gemini intelligence agents, fal.ai & ElevenLabs adapters, durable Inngest orchestrator, dedicated FFmpeg Docker worker, replaceable Stripe payment adapter + webhooks, RBAC admin dashboard + audit logs, HTTP security headers + rate limiting + cross-cutting security audit tests, CI workflow, Docker Compose config, and production deployment guide.

Next step: provision live cloud accounts/secrets using [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and complete the pre-launch end-to-end smoke test checklist.

Live two-account Supabase testing requires provisioning a Supabase project, filling `.env.local`, and applying `supabase/migrations/202612200001_initial_schema.sql` + `supabase/seed.sql`.

## Workspace Structure
- `apps/web` — Next.js App Router application + Tailwind CSS + shadcn/ui config + `/api/v1/health`
- `apps/worker` — Containerized worker scaffold (`Dockerfile` with FFmpeg)
- `packages/shared-types` — Domain types and contracts
- `packages/validation` — Environment, request, and capability validation (Zod)
- `packages/studio-config` — Seven specialized studio configurations
- `packages/ai-providers` — Provider-agnostic interfaces (Gemini, fal.ai, audio, image)
- `packages/ai-orchestrator` — Pipeline stage definitions and job transition rules
- `packages/video-engine` — FFmpeg render contract
- `packages/billing` — Credit estimation formula and ledger types
- `packages/database` — Canonical database table constants
- `supabase/` — Local config, migrations directory, and seed placeholder
- `tests/` — Unit, integration, and E2E test directories
- `docs/` — PRD, architecture, database, API, and deployment docs

## Package Manager
This workspace uses **npm workspaces** (`package.json` `"workspaces": ["apps/*", "packages/*"]`). A `pnpm-workspace.yaml` is also present for compatibility with pnpm tooling.

## Commands
```bash
npm install
npm run build
npm run typecheck
npm run lint
npm test
npm run dev
```

## Environment Setup
1. Copy `.env.example` to `.env.local`.
2. Fill in credentials as each integration phase is implemented.
3. Never commit `.env` or `.env.local` or expose non-`NEXT_PUBLIC_` variables to client code.

## Documentation
- [Product Requirements](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database Design](docs/DATABASE.md)
- [API Specification](docs/API.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
