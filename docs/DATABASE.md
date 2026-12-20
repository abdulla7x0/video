# AI Video Studio — Database Design

Initial production schema migration is implemented in [`supabase/migrations/202612200001_initial_schema.sql`](../supabase/migrations/202612200001_initial_schema.sql) with seed data in [`supabase/seed.sql`](../supabase/seed.sql).

## Planned Core Tables
| Table | Purpose |
| --- | --- |
| `profiles` | User profiles linked to `auth.users` |
| `plans` | Subscription plans and monthly credit allocations |
| `subscriptions` | Active/past subscriptions per user |
| `credit_wallets` | Current non-negative credit balance per user |
| `credit_transactions` | Immutable idempotent credit ledger |
| `studios` | Studio definitions and configurations |
| `projects` | User video projects |
| `reference_assets` | Uploaded and linked reference media metadata |
| `style_profiles` | Extracted reference style analysis JSON |
| `scripts` | Versioned scripts per project |
| `storyboards` | Versioned structured storyboard plans |
| `scenes` | Individual retryable scene records |
| `generation_jobs` | Asynchronous production jobs and stages |
| `provider_tasks` | External provider request tracking |
| `media_assets` | Generated clip/image/audio storage keys |
| `render_jobs` | FFmpeg assembly tasks |
| `exports` | Final downloadable MP4 exports |
| `webhook_events` | Provider and payment webhook idempotency |
| `admin_audit_logs` | Administrative action audit trail |
| `support_tickets` | Customer support tickets |

## Mandatory Launch Safeguards
- Row Level Security (RLS) on every user-owned table.
- Foreign-key indexes and valid job status transition constraints.
- Server-side atomic PostgreSQL RPC for credit reservations/deductions/refunds using row locks and idempotency keys.
- Private storage buckets with signed URLs.
- Server-side admin role verification.
