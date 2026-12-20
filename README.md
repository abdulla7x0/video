# SkillReel

**Teach your AI any video style.**

SkillReel is a curated subscription library of **Video Style Skills** for AI coding agents (Claude Code, Antigravity, Cursor, Codex, etc.), plus an **AI Script Studio** that runs directly on the **user's own API key (BYOK)**.

- **NOT** a video generator and **NOT** a video editor. We build no video model and carry zero AI generation costs.
- The **AI agent** is the worker on your computer.
- The **Skill** is a packaged ZIP workflow (`SKILL.md`, style analysis, prompt templates, tool setup, editing rules, checklist, examples, `script_template`, `script_rules`).
- **Pro** is **$5/month** ($48/year) strictly for the full skill library, updates, and unlimited saved scripts.

---

## Core Architecture
- **Web App:** Next.js 15 App Router, TypeScript, Tailwind CSS (dark-first + light mode toggle), Framer Motion
- **Auth & DB:** Supabase (Auth, PostgreSQL, Row Level Security)
- **Payments:** Stripe Checkout, Customer Portal, webhooks (`customer.subscription.*`, `invoice.payment_failed` grace period, one-time packs)
- **Skill Packaging:** Zero-dependency standards-compliant ZIP builder & validator (`apps/web/lib/zip.ts` + `apps/web/lib/skills/packager.ts`)
- **BYOK Security:** Non-extractable Web Crypto AES-256-GCM key in IndexedDB encrypting the vault in `localStorage`. Direct browser streaming to Anthropic, OpenAI, Google Gemini, OpenRouter, or local Ollama/LM Studio. Thin stateless CORS proxy fallback (`/api/v1/ai/proxy`) with zero storage and zero logging. Optional AES-256-GCM server sync (`/api/v1/ai/settings`, OFF by default).

---

## Quick Start
```bash
npm install
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_* and STRIPE_* when ready
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

## Database Setup (Supabase)
1. Create a Supabase project.
2. Run `supabase/migrations/202612210001_skillreel_schema.sql`.
3. Run `supabase/seed_skillreel.sql` (seeds categories and tags).
4. Promote your admin account:
   ```sql
   update public.profiles set role = 'super_admin' where id = '<your-auth-uuid>';
   ```

## Stripe Setup
1. Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
2. Optionally set `STRIPE_PRICE_PRO_MONTHLY` and `STRIPE_PRICE_PRO_YEARLY`.
3. Register webhook endpoint: `https://<your-domain>/api/v1/stripe/webhook` for:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`

## How to Rename the Platform
Update `name`, `shortName`, `domain`, and `supportEmail` in **one file**: `apps/web/lib/site-config.ts`.

## How to Add a Skill or Edit Script Templates
Edit `apps/web/lib/skills/catalog-free.ts` or `apps/web/lib/skills/catalog-pro.ts`.
Each skill's `scriptTemplate` and `scriptRules` are automatically injected into Script Studio's system prompt, and its ZIP package is built dynamically with `buildSkillPackageZip()`.

## Verification Commands
```bash
npm run build
npm run typecheck
npm test
```
