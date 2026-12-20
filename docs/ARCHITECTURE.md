# AI Video Studio — Architecture

## Monorepo Layout
- `apps/web`: Next.js App Router frontend + versioned `/api/v1` server endpoints.
- `apps/worker`: Dedicated containerized worker for durable background orchestration and FFmpeg video rendering. Never run FFmpeg inside Next.js API routes.
- `packages/shared-types`: Shared TypeScript domain contracts and unions.
- `packages/validation`: Zod environment validation, request validation, and model capability checks.
- `packages/studio-config`: Shared configuration registry for all seven studios.
- `packages/ai-providers`: Provider-agnostic interfaces for text/multimodal (Gemini), video (fal.ai), image, and audio/TTS.
- `packages/ai-orchestrator`: 10-stage pipeline definitions and job status transition rules.
- `packages/video-engine`: Render job request/result interfaces for FFmpeg assembly.
- `packages/billing`: Credit estimation formula and ledger entry types.
- `packages/database`: Canonical table name registry (Supabase client/migrations arrive in Phase 3).
- `supabase`: Local Supabase config, migrations directory, and seed placeholder.
- `tests`: Unit, integration, and E2E test suites.

## Separation of Concerns
Studios, frontend components, AI provider adapters, orchestration logic, billing/credits, media rendering, and database operations remain strictly isolated in dedicated packages.

## Multi-Stage Production Pipeline
1. Reference Analysis
2. Creative Direction
3. Scriptwriting
4. Storyboarding
5. Asset Generation
6. Video Generation
7. Audio Generation
8. Video Assembly (FFmpeg worker)
9. Quality Control
10. Final Export

## Security Boundaries
- Only `NEXT_PUBLIC_*` environment variables are browser-safe.
- All third-party API keys remain server-side only.
- Media storage uses private Cloudflare R2 buckets with presigned URLs.
- Credits are reserved/deducted/refunded exclusively server-side via atomic PostgreSQL transactions (Phase 3/9).
- URL reference handling must enforce SSRF protections and rights/API checks (Phase 4).
