import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertProductionEnv,
  getEnvReadinessReport,
  validateClientEnv,
  validateServerEnv,
  validateSettingsAgainstModelCapabilities,
} from "../../packages/validation/dist/index.js";
import { getAllStudios, getStudioBySlug } from "../../packages/studio-config/dist/index.js";
import { calculateRequiredCredits } from "../../packages/billing/dist/index.js";
import {
  PRODUCTION_PIPELINE_STAGES,
  canTransitionJobStatus,
} from "../../packages/ai-orchestrator/dist/index.js";
import { DATABASE_TABLES } from "../../packages/database/dist/index.js";

describe("environment validation", () => {
  it("parses empty optional integration keys in development", () => {
    const env = validateServerEnv({
      NODE_ENV: "development",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      GEMINI_API_KEY: "",
      FAL_KEY: "",
    });
    assert.equal(env.NODE_ENV, "development");
    assert.equal(env.GEMINI_API_KEY, undefined);
    assert.equal(env.FAL_KEY, undefined);

    const readiness = getEnvReadinessReport(env);
    assert.equal(readiness.groups.app, true);
    assert.equal(readiness.groups.gemini, false);
    assert.equal(readiness.groups.fal, false);
    assert.ok(readiness.missingRequiredForProduction.includes("GEMINI_API_KEY"));
  });

  it("rejects invalid URLs", () => {
    assert.throws(() =>
      validateClientEnv({
        NEXT_PUBLIC_APP_URL: "not-a-url",
      }),
    );
  });

  it("throws when production environment is missing required variables", () => {
    const env = validateServerEnv({
      NODE_ENV: "production",
      NEXT_PUBLIC_APP_URL: "https://example.com",
    });
    assert.throws(() => assertProductionEnv(env), /Missing required production environment variables/);
  });
});

describe("studio configuration", () => {
  it("registers all seven unique studios and keeps operational false in Phase 1", () => {
    const studios = getAllStudios();
    assert.equal(studios.length, 7);
    const slugs = new Set(studios.map((s) => s.slug));
    assert.equal(slugs.size, 7);
    assert.equal(studios.every((s) => s.operational === false), true);
    assert.equal(getStudioBySlug("documentary")?.releaseTarget, "mvp");
    assert.equal(getStudioBySlug("stickman")?.releaseTarget, "mvp");
  });
});

describe("generation capability validation", () => {
  it("rejects unsupported aspect ratio, resolution, and reference types", () => {
    const result = validateSettingsAgainstModelCapabilities(
      {
        durationSeconds: 60,
        aspectRatio: "1:1",
        resolution: "1080p",
        hasVideoReference: true,
      },
      {
        modelId: "test-model",
        provider: "fal",
        textToVideo: true,
        imageToVideo: true,
        videoReferences: false,
        nativeAudio: false,
        supportedRatios: ["9:16", "16:9"],
        supportedResolutions: ["720p"],
        maxDurationSeconds: 10,
      },
    );
    assert.equal(result.valid, false);
    assert.equal(result.errors.length, 3);
  });
});

describe("credit calculation", () => {
  it("computes required credits with retry and margin factors", () => {
    const estimate = calculateRequiredCredits({
      sceneCount: 8,
      durationSeconds: 60,
      videoCostPerSecondUsd: 0.3,
      imageCostPerSceneUsd: 0.05,
      audioCostUsd: 0.2,
      renderAndStorageCostUsd: 0.4,
      expectedRetryFactor: 1.15,
      costPerCreditUsd: 0.05,
      marginFactor: 1.5,
    });
    assert.equal(estimate.videoCostUsd, 18);
    assert.equal(estimate.imageCostUsd, 0.4);
    assert.ok(estimate.requiredCredits > 0);
  });

  it("rejects invalid margin or retry factors", () => {
    assert.throws(() =>
      calculateRequiredCredits({
        sceneCount: 1,
        durationSeconds: 10,
        videoCostPerSecondUsd: 0.3,
        imageCostPerSceneUsd: 0,
        audioCostUsd: 0,
        renderAndStorageCostUsd: 0,
        expectedRetryFactor: 1,
        costPerCreditUsd: 0.05,
        marginFactor: 0.5,
      }),
    );
  });
});

describe("orchestrator & schema contracts", () => {
  it("defines the 10-stage production pipeline and valid job transitions", () => {
    assert.equal(PRODUCTION_PIPELINE_STAGES.length, 10);
    assert.equal(canTransitionJobStatus("queued", "analyzing"), true);
    assert.equal(canTransitionJobStatus("completed", "queued"), false);
    assert.equal(canTransitionJobStatus("failed", "retrying"), true);
  });

  it("exports canonical database table names", () => {
    assert.equal(DATABASE_TABLES.creditWallets, "credit_wallets");
    assert.equal(DATABASE_TABLES.generationJobs, "generation_jobs");
    assert.equal(DATABASE_TABLES.webhookEvents, "webhook_events");
  });
});
