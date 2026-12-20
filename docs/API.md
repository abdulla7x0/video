# AI Video Studio — Internal API Specification

Base path: `/api/v1`

## Implemented in Phase 1
| Endpoint | Method | Status | Purpose |
| --- | --- | --- | --- |
| `/api/v1/health` | `GET` | Live | Returns service status and environment integration readiness flags (no secret values exposed). |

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
