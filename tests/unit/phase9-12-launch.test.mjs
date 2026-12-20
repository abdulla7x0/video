import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { cleanupExpiredTempFiles } from "../../apps/worker/dist/cleanup.js";
import { buildSignedCallbackHeaders } from "../../apps/worker/dist/callback-client.js";
import { verifyWorkerCallback } from "../../packages/ai-orchestrator/dist/index.js";

describe("Phase 9–12 — Worker cleanup, signed callbacks, admin validator & env separation", () => {
  it("deletes expired temp worker files safely while keeping fresh files", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "worker-cleanup-test-"));
    const oldFile = path.join(dir, "old.mp4");
    const freshFile = path.join(dir, "fresh.mp4");
    fs.writeFileSync(oldFile, "old");
    fs.writeFileSync(freshFile, "fresh");

    const now = Date.now();
    fs.utimesSync(oldFile, new Date(now - 7200_000), new Date(now - 7200_000));

    const res = cleanupExpiredTempFiles(dir, 3600_000, now);
    assert.equal(res.deleted.length, 1);
    assert.equal(fs.existsSync(oldFile), false);
    assert.equal(fs.existsSync(freshFile), true);

    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("produces worker callback HMAC headers verified cleanly by web API verifier", () => {
    const payload = JSON.stringify({ jobId: "00000000-0000-0000-0000-000000000001", nextStatus: "completed", progress: 100 });
    const secret = "shared-worker-secret";
    const headers = buildSignedCallbackHeaders(payload, secret);
    assert.equal(verifyWorkerCallback(payload, headers["x-worker-signature"], secret), true);
  });

  it("enforces admin RBAC and declarative validator on /api/v1/admin/skills/validate", () => {
    const route = fs.readFileSync(
      path.resolve(process.cwd(), "apps/web/app/api/v1/admin/skills/validate/route.ts"),
      "utf8",
    );
    assert.match(route, /requireApiAdmin\(/);
    assert.match(route, /validateDeclarativeSkillPackagePaths\(/);
    assert.match(route, /assertAllowlistedTools\(/);
  });

  it("keeps .env.example separated from user-owned API keys", () => {
    const env = fs.readFileSync(path.resolve(process.cwd(), ".env.example"), "utf8");
    assert.match(env, /CREDENTIAL_ENCRYPTION_KEY=/);
    assert.match(env, /REDIS_URL=/);
    assert.match(env, /WORKER_CALLBACK_SECRET=/);
    assert.match(env, /PAYMENT_PROVIDER=/);
    assert.doesNotMatch(env, /^FAL_KEY=/m);
    assert.doesNotMatch(env, /^ELEVENLABS_API_KEY=/m);
  });
});
