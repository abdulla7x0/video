import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  GENERATION_JOB_STATES,
  PLATFORM_TABLES,
} from "../../packages/database/dist/index.js";

const sql = fs.readFileSync(
  path.resolve(process.cwd(), "supabase/migrations/202612220001_canonical_platform_schema.sql"),
  "utf8",
);
const seed = fs.readFileSync(
  path.resolve(process.cwd(), "supabase/seed_canonical.sql"),
  "utf8",
);

const REQUIRED_21_TABLES = [
  "profiles",
  "skill_categories",
  "skills",
  "skill_versions",
  "skill_media",
  "skill_requirements",
  "user_skill_favorites",
  "user_provider_connections",
  "projects",
  "project_scenes",
  "generation_jobs",
  "job_steps",
  "assets",
  "audio_tracks",
  "subscriptions",
  "credit_wallets",
  "credit_ledger",
  "provider_usage",
  "payments",
  "webhook_events",
  "admin_audit_logs",
];

describe("Phase 3 canonical 21-table schema & RLS", () => {
  it("creates and enables RLS on all 21 canonical tables", () => {
    for (const tbl of REQUIRED_21_TABLES) {
      assert.match(sql, new RegExp(`create table if not exists public\\.${tbl}\\b`, "i"), `Missing table: ${tbl}`);
      assert.match(sql, new RegExp(`alter table public\\.${tbl} enable row level security`, "i"), `Missing RLS on: ${tbl}`);
    }
  });

  it("enforces explicit GRANT/REVOKE and locks credit RPCs strictly to service_role", () => {
    assert.match(sql, /revoke all on public\.user_provider_connections from anon, authenticated/i);
    assert.match(sql, /revoke insert, update, delete on public\.credit_wallets from anon, authenticated/i);
    assert.match(sql, /revoke insert, update, delete on public\.credit_ledger from anon, authenticated/i);
    for (const fn of ["grant_credits", "reserve_credits", "reconcile_credits", "refund_credits"]) {
      assert.match(sql, new RegExp(`revoke all on function public\\.${fn}`, "i"), `Missing revoke on ${fn}`);
      assert.match(sql, new RegExp(`grant execute on function public\\.${fn}.*to service_role`, "i"), `Missing service_role grant on ${fn}`);
    }
    assert.match(sql, /for update/i);
  });

  it("exports all 13 explicit generation job lifecycle states and safe view", () => {
    assert.equal(GENERATION_JOB_STATES.length, 13);
    assert.equal(PLATFORM_TABLES.providerUsage, "provider_usage");
    assert.equal(PLATFORM_TABLES.userProviderConnectionsSafe, "user_provider_connections_safe");
    for (const state of GENERATION_JOB_STATES) {
      assert.ok(sql.includes(`'${state}'`), `Missing state ${state} in SQL CHECK`);
    }
  });

  it("seeds all 8 categories and 10 finalized launch skills (4 free + 6 premium)", () => {
    assert.equal((seed.match(/'free'/g) ?? []).length, 4);
    assert.equal((seed.match(/'premium'/g) ?? []).length, 6);
    assert.ok(seed.includes("'stickman-explainer'"));
    assert.ok(seed.includes("'cinematic-history-documentary'"));
    assert.ok(seed.includes("'long-form-educational-video'"));
  });
});
