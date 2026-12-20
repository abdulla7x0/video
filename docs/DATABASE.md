# AI Video Skills Platform — Database Schema Plan (Phase 3 Target)

> Note: Existing migrations `202612200001_initial_schema.sql` through `202612200003_user_api_keys.sql` belong to the legacy hosted video-generator schema. In Phase 3, a clean marketplace schema migration will replace/coexist with it cleanly.

## Target Tables (18 Core Marketplace Tables)
1. `users` — managed by Supabase `auth.users`
2. `profiles` — 1:1 with `auth.users` (`username`, `display_name`, `bio`, `avatar_url`, `website_url`, `status`)
3. `roles` — explicit RBAC role assignments (`user`, `creator`, `moderator`, `admin`, `super_admin`)
4. `categories` — admin-manageable skill categories (seeded with the 7 core categories A–G)
5. `tags` — normalized tags (`slug`, `name`) + `skill_tags` join table
6. `skills` — canonical marketplace record (`id`, `slug`, `name`, `short_description`, `full_description`, `category_id`, `creator_id`, `origin`, `pricing_model`, `price_cents`, `license`, `status`, `is_featured`, `current_version_id`, `contains_executable_scripts`, `has_paid_external_apis`, `is_seed_demo`)
7. `skill_versions` — immutable semantic versions (`id`, `skill_id`, `version`, `changelog`, `manifest_json`, `disclosure_json`, `status`, `published_at`, `created_at`) — **never overwrite older published versions**
8. `skill_packages` — private object storage records tied to a single `skill_version_id` (`storage_key`, `sha256_checksum`, `size_bytes`, `file_count`, `scan_status`, `scan_summary`, `executable_files_json`)
9. `skill_media` — cover image, preview video/demo clip, and screenshots per skill
10. `skill_dependencies` — structured runtime/CLI/package/MCP/API requirements per `skill_version_id`
11. `agent_compatibility` — compatibility matrix per `skill_version_id` & `agent_id` (`antigravity`, `claude-code`, `generic`)
12. `favorites` — `(user_id, skill_id)` unique saved skills
13. `downloads` — real download event log (`user_id` nullable for anon if allowed, `skill_id`, `skill_version_id`, `agent_id`, `downloaded_at`)
14. `reviews` — user ratings/reviews (shown in UI **only when real rows exist**)
15. `creator_submissions` — review queue linking creator, skill/version, reviewer, decision, notes, timestamps
16. `reports` — safety/IP/broken-skill user reports handled by admins
17. `announcements` — homepage/platform notices managed by admins
18. `audit_logs` — append-only log of all privileged/admin/moderation mutations

## Future-Ready Monetization Columns
`skills.pricing_model` (`free` | `paid` | `freemium`), `skills.price_cents`, plus future `purchases` / `creator_payouts` tables without integrating fake checkout flows in MVP.

## Security / RLS Rules
- Enable RLS on every public table.
- Public `SELECT` only for `approved` skills, their published `skill_versions`, public `categories`/`tags`/`skill_media`, and non-rejected `reviews`.
- Private `skill_packages` storage keys never exposed publicly; served via short-lived signed URLs from authenticated/rate-limited server route handlers.
- Creators can only mutate their own `draft`/`rejected` skills and create new `skill_versions` for review.
- Admins verified server-side against `roles` (never trusting client claims).
