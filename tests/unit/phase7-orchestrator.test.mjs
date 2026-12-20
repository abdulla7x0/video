import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import {
  buildCreditIdempotencyKey,
  canTransitionJobStatus,
  computeRetryBackoffMs,
  verifyHmacSignature,
} from "../../packages/ai-orchestrator/dist/index.js";

describe("Phase 7 webhook signature verification", () => {
  const secret = "test-webhook-secret-value";
  const rawBody = JSON.stringify({ request_id: "req_123", status: "OK" });
  const validHex = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

  it("accepts valid raw hex and sha256= prefixed HMAC signatures", () => {
    assert.equal(verifyHmacSignature({ rawBody, signatureHeader: validHex, secret }), true);
    assert.equal(
      verifyHmacSignature({ rawBody, signatureHeader: `sha256=${validHex}`, secret }),
      true,
    );
  });

  it("rejects tampered bodies, wrong secrets, and malformed headers", () => {
    assert.equal(
      verifyHmacSignature({ rawBody: rawBody + " ", signatureHeader: validHex, secret }),
      false,
    );
    assert.equal(
      verifyHmacSignature({ rawBody, signatureHeader: validHex, secret: "wrong-secret" }),
      false,
    );
    assert.equal(verifyHmacSignature({ rawBody, signatureHeader: "not-hex", secret }), false);
    assert.equal(verifyHmacSignature({ rawBody, signatureHeader: null, secret }), false);
  });
});

describe("Phase 7 retries, idempotency, and state machine", () => {
  it("computes deterministic credit idempotency keys", () => {
    assert.equal(buildCreditIdempotencyKey("reserve", "job-1"), "reserve:job-1");
    assert.equal(buildCreditIdempotencyKey("refund", "job-1"), "refund:job-1");
    assert.notEqual(
      buildCreditIdempotencyKey("reserve", "job-1"),
      buildCreditIdempotencyKey("refund", "job-1"),
    );
  });

  it("computes capped exponential backoff delays", () => {
    assert.equal(computeRetryBackoffMs(1, 1000, 10_000), 1000);
    assert.equal(computeRetryBackoffMs(2, 1000, 10_000), 2000);
    assert.equal(computeRetryBackoffMs(3, 1000, 10_000), 4000);
    assert.equal(computeRetryBackoffMs(10, 1000, 10_000), 10_000);
  });

  it("enforces safe job transitions for cancellation and terminal states", () => {
    assert.equal(canTransitionJobStatus("queued", "cancelled"), true);
    assert.equal(canTransitionJobStatus("generating_scenes", "cancelled"), true);
    assert.equal(canTransitionJobStatus("completed", "cancelled"), false);
    assert.equal(canTransitionJobStatus("cancelled", "queued"), false);
  });
});
