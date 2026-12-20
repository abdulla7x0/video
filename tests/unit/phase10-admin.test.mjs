import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

describe("Phase 10 admin RBAC security invariants", () => {
  const adminRoutes = [
    "apps/web/app/api/v1/admin/overview/route.ts",
    "apps/web/app/api/v1/admin/users/route.ts",
    "apps/web/app/api/v1/admin/users/[id]/route.ts",
    "apps/web/app/api/v1/admin/credits/adjust/route.ts",
    "apps/web/app/api/v1/admin/jobs/route.ts",
    "apps/web/app/api/v1/admin/audit-logs/route.ts",
  ];

  it("enforces server-side requireApiAdmin() on every admin API route", () => {
    for (const relPath of adminRoutes) {
      const fullPath = path.resolve(process.cwd(), relPath);
      const source = fs.readFileSync(fullPath, "utf8");
      assert.match(source, /requireApiAdmin\(\)/, `Missing requireApiAdmin() in ${relPath}`);
      assert.match(source, /isAuthFailure\(auth\)/, `Missing isAuthFailure(auth) in ${relPath}`);
    }
  });

  it("records audit logs on destructive/privileged admin mutations", () => {
    const userMut = fs.readFileSync(
      path.resolve(process.cwd(), "apps/web/app/api/v1/admin/users/[id]/route.ts"),
      "utf8",
    );
    const creditMut = fs.readFileSync(
      path.resolve(process.cwd(), "apps/web/app/api/v1/admin/credits/adjust/route.ts"),
      "utf8",
    );
    assert.match(userMut, /recordAdminAuditLog\(/);
    assert.match(userMut, /SELF_ACTION_BLOCKED/);
    assert.match(creditMut, /recordAdminAuditLog\(/);
    assert.match(creditMut, /rpc\("grant_credits"/);
  });

  it("never exposes provider API key values in admin providers page", () => {
    const providersPage = fs.readFileSync(
      path.resolve(process.cwd(), "apps/web/app/admin/providers/page.tsx"),
      "utf8",
    );
    assert.doesNotMatch(providersPage, /process\.env\.FAL_KEY/);
    assert.doesNotMatch(providersPage, /process\.env\.GEMINI_API_KEY/);
    assert.doesNotMatch(providersPage, /process\.env\.ELEVENLABS_API_KEY/);
  });
});
