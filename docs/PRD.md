# AI Video Studio — Product Requirements Summary

## Product Definition
- **Product category:** Public AI-powered video production SaaS.
- **Core promise:** Turn an idea or reference video into a finished, professionally assembled video without requiring users to learn AI models, prompts, 3D software, camera direction, or video editing.
- **Business model:** Subscription + credits (never unlimited flat-rate video generation).

## Seven Specialized Studios
All seven studios share one production engine driven by `@ai-video-studio/studio-config`:
1. Stickman Studio (MVP)
2. Documentary Studio (MVP)
3. Pixel 3D Studio (Expansion)
4. Roblox Story Studio (Expansion)
5. Photorealistic 3D Studio (Expansion)
6. Cinematic Documentary Studio (Expansion)
7. 2D Animation Studio (Expansion)

Studios remain marked `operational: false` until their real end-to-end generation workflow passes verification.

## Phased Rollout
- **Phase 1:** Foundation and project setup (current).
- **Phase 2:** UI and design system.
- **Phase 3:** Authentication and database (Supabase + RLS).
- **Phase 4:** Reference management (R2 uploads + safe URL validation).
- **Phase 5:** Gemini intelligence (analysis, scripts, storyboards).
- **Phase 6:** AI provider integrations (fal.ai, image, voice, capability registry).
- **Phase 7:** Automatic production orchestrator (Inngest jobs, retries, webhooks).
- **Phase 8:** Video rendering engine (FFmpeg in `apps/worker`).
- **Phase 9:** Credits and payments (ledger, Stripe adapter, refunds).
- **Phase 10:** Admin dashboard (server-side RBAC).
- **Phase 11:** Testing and security.
- **Phase 12:** Production deployment.
