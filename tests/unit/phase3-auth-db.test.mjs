import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  createProjectSchema,
  sanitizeRedirectPath,
  updateProfileSchema,
  updateProjectSchema,
} from "../../packages/validation/dist/index.js";
import { DATABASE_TABLES, isAdminRole } from "../../packages/database/dist/index.js";

describe("Phase 3 auth & project validation", () => {
  it("prevents open redirects in sanitizeRedirectPath", () => {
    assert.equal(sanitizeRedirectPath("/dashboard/create?studio=stickman"), "/dashboard/create?studio=stickman");
    assert.equal(sanitizeRedirectPath("https://evil.example/phish"), "/dashboard");
    assert.equal(sanitizeRedirectPath("//evil.example"), "/dashboard");
    assert.equal(sanitizeRedirectPath("/\\evil.example"), "/dashboard");
    assert.equal(sanitizeRedirectPath(""), "/dashboard");
    assert.equal(sanitizeRedirectPath(null), "/dashboard");
  });

  it("blocks privileged field injection on profile updates", () => {
    assert.equal(updateProfileSchema.safeParse({ full_name: "Alex", username: "alex_01" }).success, true);
    assert.equal(updateProfileSchema.safeParse({ role: "super_admin" }).success, false);
    assert.equal(updateProfileSchema.safeParse({ status: "active" }).success, false);
    assert.equal(updateProfileSchema.safeParse({ username: "bad name!" }).success, false);
  });

  it("validates project create/update payloads strictly", () => {
    assert.equal(
      createProjectSchema.safeParse({
        studio_slug: "documentary",
        title: "Black Holes Explained",
        prompt: "Explain what happens inside a black hole in 60 seconds.",
      }).success,
      true,
    );
    assert.equal(
      createProjectSchema.safeParse({
        studio_slug: "documentary",
        title: "Hack",
        prompt: "Attempt user_id injection",
        user_id: "00000000-0000-0000-0000-000000000000",
      }).success,
      false,
    );
    assert.equal(updateProjectSchema.safeParse({ title: "Updated Title" }).success, true);
  });

  it("checks admin roles accurately", () => {
    assert.equal(isAdminRole("user"), false);
    assert.equal(isAdminRole("admin"), true);
    assert.equal(isAdminRole("super_admin"), true);
    assert.equal(isAdminRole(null), false);
  });
});

describe("Phase 3 SQL migration security invariants", () => {
  const migrationPath = path.resolve(
    process.cwd(),
    "supabase/migrations/202612200001_initial_schema.sql",
  );
  const sql = fs.readFileSync(migrationPath, "utf8");

  it("creates and enables RLS on all 20 canonical tables", () => {
    const tables = Object.values(DATABASE_TABLES);
    assert.equal(tables.length, 20);
    for (const table of tables) {
      assert.match(sql, new RegExp(`create table if not exists public\\.${table}\\b`));
      assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security;`));
    }
  });

  it("locks credit RPCs to service_role with row locking and idempotency", () => {
    assert.match(sql, /function public\.reserve_credits\(/);
    assert.match(sql, /function public\.refund_credits\(/);
    assert.match(sql, /function public\.grant_credits\(/);
    assert.match(sql, /for update;/);
    assert.match(sql, /revoke all on function public\.reserve_credits.*from public, anon, authenticated;/);
    assert.match(sql, /grant execute on function public\.reserve_credits.*to service_role;/);
  });

  it("auto-provisions profile and wallet and protects privileged profile columns", () => {
    assert.match(sql, /trigger on_auth_user_created/);
    assert.match(sql, /function public\.protect_profile_privileged_columns\(/);
    assert.match(sql, /function public\.is_admin\(/);
  });
});
