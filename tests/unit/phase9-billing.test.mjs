import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SERVER_CREDIT_PACKS,
  buildPaymentCreditIdempotencyKey,
  getCreditPackById,
} from "../../packages/billing/dist/index.js";

describe("Phase 9 billing catalog & idempotency", () => {
  it("resolves credit packs strictly from the server-authoritative catalog", () => {
    assert.ok(SERVER_CREDIT_PACKS.length >= 3);
    const pack = getCreditPackById("pack_500");
    assert.equal(pack?.credits, 500);
    assert.equal(pack?.priceCentsUsd, 2900);
    assert.equal(getCreditPackById("fake_free_100000"), undefined);
  });

  it("builds deterministic payment webhook credit idempotency keys", () => {
    assert.equal(
      buildPaymentCreditIdempotencyKey("stripe", "evt_123"),
      "payment:stripe:evt_123",
    );
    assert.notEqual(
      buildPaymentCreditIdempotencyKey("stripe", "evt_123"),
      buildPaymentCreditIdempotencyKey("stripe", "evt_124"),
    );
  });
});
