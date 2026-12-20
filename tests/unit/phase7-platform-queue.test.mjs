import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  PLATFORM_JOB_STATES,
  PLATFORM_QUEUES,
  assertNoSecretsInQueuePayload,
  buildPlatformCreditIdempotencyKey,
  buildJobIdempotencyKey,
  canTransitionPlatformJobState,
  isTerminalPlatformJobState,
  selectScenesForRetry,
  signWorkerCallback,
  verifyWorkerCallback,
} from "../../packages/ai-orchestrator/dist/index.js";

describe("Phase 7 — Platform Queue, 13-State Lifecycle & Worker Callback", () => {
  it("defines all 13 explicit job states and safe transitions", () => {
    assert.equal(PLATFORM_JOB_STATES.length, 13);
    assert.equal(canTransitionPlatformJobState("draft", "validating"), true);
    assert.equal(canTransitionPlatformJobState("rendering", "quality_check"), true);
    assert.equal(canTransitionPlatformJobState("completed", "queued"), false);
    assert.equal(canTransitionPlatformJobState("cancelled", "queued"), false);
    assert.equal(canTransitionPlatformJobState("failed", "generating_assets"), true);
    assert.equal(isTerminalPlatformJobState("completed"), true);
    assert.equal(isTerminalPlatformJobState("failed"), false);
  });

  it("blocks raw API keys/secrets from entering Redis/BullMQ queue payloads", () => {
    assert.ok(PLATFORM_QUEUES.videoGeneration);
    assert.ok(PLATFORM_QUEUES.ffmpegRender);
    assert.doesNotThrow(() =>
      assertNoSecretsInQueuePayload({ jobId: "j1", projectId: "p1", userId: "u1" }),
    );
    assert.throws(
      () => assertNoSecretsInQueuePayload({ jobId: "j1", apiKey: "sk-leak" }),
      /QUEUE_SECRET_FORBIDDEN/,
    );
    assert.throws(
      () => assertNoSecretsInQueuePayload({ encrypted_credentials: "v1.abc" }),
      /QUEUE_SECRET_FORBIDDEN/,
    );
  });

  it("builds deterministic idempotency keys and preserves completed scenes on retry", () => {
    assert.equal(
      buildJobIdempotencyKey("proj1", "ver1", "abc"),
      "job:proj1:ver1:abc",
    );
    assert.equal(buildPlatformCreditIdempotencyKey("refund", "job1"), "credit:refund:job1");

    const retry = selectScenesForRetry([
      { sceneNumber: 1, status: "ready", assetId: "a1" },
      { sceneNumber: 2, status: "failed", assetId: null },
      { sceneNumber: 3, status: "ready", assetId: "a3" },
      { sceneNumber: 4, status: "pending", assetId: null },
    ]);
    assert.deepEqual(
      retry.map((s) => s.sceneNumber),
      [2, 4],
    );
  });

  it("signs and verifies worker callbacks with constant-time HMAC-SHA256", () => {
    const body = JSON.stringify({ jobId: "123", nextStatus: "completed", progress: 100 });
    const secret = "test-worker-secret-123";
    const sig = signWorkerCallback(body, secret);
    assert.equal(verifyWorkerCallback(body, sig, secret), true);
    assert.equal(verifyWorkerCallback(body + " ", sig, secret), false);
    assert.equal(verifyWorkerCallback(body, sig, "wrong-secret"), false);
    assert.equal(verifyWorkerCallback(body, null, secret), false);
  });

  it("protects /api/v1/worker/callback with signature verification and credit RPCs", () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), "apps/web/app/api/v1/worker/callback/route.ts"),
      "utf8",
    );
    assert.match(src, /verifyWorkerCallback\(/);
    assert.match(src, /WORKER_CALLBACK_SECRET/);
    assert.match(src, /reconcile_credits/);
    assert.match(src, /refund_credits/);
  });
});
