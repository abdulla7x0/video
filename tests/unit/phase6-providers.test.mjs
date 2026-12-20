import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ElevenLabsAudioProvider,
  FalImageProvider,
  FalVideoProvider,
  ModelCapabilityRegistry,
} from "../../packages/ai-providers/dist/index.js";

describe("Phase 6 ModelCapabilityRegistry", () => {
  const registry = new ModelCapabilityRegistry();

  it("selects the cheapest compatible text-to-video model for 720p", () => {
    const selected = registry.selectModel({
      aspectRatio: "9:16",
      resolution: "720p",
      needsImageToVideo: false,
    });
    assert.equal(selected?.modelId, "fal-ai/kling-video/v1.6/standard/text-to-video");
  });

  it("selects an image-to-video model when needsImageToVideo is true", () => {
    const selected = registry.selectModel({
      aspectRatio: "16:9",
      resolution: "1080p",
      needsImageToVideo: true,
    });
    assert.equal(selected?.imageToVideo, true);
    assert.ok(selected?.supportedResolutions.includes("1080p"));
  });

  it("returns undefined when no model supports requested capabilities", () => {
    const selected = registry.selectModel({
      aspectRatio: "1:1",
      resolution: "1080p",
      needsVideoReferences: true,
    });
    assert.equal(selected, undefined);
  });

  it("estimates video generation cost from registered per-second rate", () => {
    const cost = registry.estimateVideoCostUsd("fal-ai/veo2", 10);
    assert.equal(cost, 4);
    assert.throws(() => registry.estimateVideoCostUsd("unknown/model", 10));
  });
});

describe("Phase 6 provider adapter guards", () => {
  it("throws when API keys are missing", () => {
    assert.throws(() => new FalVideoProvider({ apiKey: "" }), /FAL_KEY/);
    assert.throws(() => new FalImageProvider({ apiKey: "  " }), /FAL_KEY/);
    assert.throws(() => new ElevenLabsAudioProvider({ apiKey: "" }), /ELEVENLABS_API_KEY/);
  });

  it("rejects unsupported model settings before making network requests", async () => {
    const provider = new FalVideoProvider({ apiKey: "test-key-not-used" });
    await assert.rejects(
      () =>
        provider.submitVideoJob({
          modelId: "fal-ai/kling-video/v1.6/standard/text-to-video",
          prompt: "Cosmic scene",
          durationSeconds: 5,
          aspectRatio: "16:9",
          resolution: "1080p",
        }),
      /not supported/,
    );
  });
});
