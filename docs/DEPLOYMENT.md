# AI Video Studio — Deployment Guide

Full production deployment happens in **Phase 12**. This document captures the architectural deployment topology decided in Phase 1.

## Runtime Services
1. **Web Application (`apps/web`)**: Next.js App Router deployed to a Node/serverless host. Handles UI, auth session, and `/api/v1` endpoints.
2. **Background Worker (`apps/worker`)**: Containerized Node.js + FFmpeg worker (`apps/worker/Dockerfile`). Runs long-running AI orchestration callbacks and FFmpeg rendering independently from web request timeouts.
3. **Database & Auth**: Supabase PostgreSQL with Row Level Security.
4. **Object Storage**: Cloudflare R2 private bucket with presigned upload/download URLs.
5. **Job Queue**: Inngest (or equivalent durable queue).
6. **Monitoring**: Sentry (`SENTRY_DSN`).

## Environment Variables
Copy `.env.example` to `.env.local` for local development. Before production launch, verify every required key in `PRODUCTION_REQUIRED_KEYS` (`packages/validation/src/env.ts`) is provisioned in your hosting secret manager.
