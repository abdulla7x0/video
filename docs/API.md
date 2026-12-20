# AI Video Skills Platform — API Specification (Target MVP)

## Active Foundation Route
- `GET /api/v1/health` — service status and environment readiness report (no secret values).

## Planned Marketplace Routes (Phases 4–10)
- `GET /api/v1/skills` — search, filter (category, tags, free/paid, agent, sort), paginate approved skills
- `GET /api/v1/skills/[slug]` — skill detail, active version, disclosures, media, compatibility, reviews
- `GET /api/v1/skills/[slug]/versions` — immutable version history & changelogs
- `GET /api/v1/skills/[slug]/download` — short-lived signed ZIP download URL + download event logging (rate-limited)
- `GET /api/v1/categories` — public category list
- `GET /api/v1/favorites` / `POST /api/v1/favorites` / `DELETE /api/v1/favorites/[skillId]` — authenticated user favorites
- `GET /api/v1/creator/skills` / `POST /api/v1/creator/skills` — creator drafts & submissions
- `POST /api/v1/creator/skills/[id]/versions` — create new immutable version & upload/validate ZIP
- `GET /api/v1/admin/submissions` / `POST /api/v1/admin/submissions/[id]/review` — approve, reject, or quarantine (server-side RBAC + audit log)
- `POST /api/v1/admin/categories` / `PATCH /api/v1/admin/categories/[id]` — manage categories
- `POST /api/v1/reports` — submit safety/broken-skill report

## Legacy Routes (Scheduled for Pruning After Sign-off)
Existing routes under `/api/inngest`, `/api/v1/generation/*`, `/api/v1/exports/*`, `/api/v1/scenes/*`, `/api/v1/providers/*`, `/api/v1/references/*`, `/api/v1/billing/*`, `/api/v1/api-keys/*`, `/api/v1/webhooks/fal`, and `/api/v1/webhooks/payments` belong to the retired hosted video-generator architecture.
