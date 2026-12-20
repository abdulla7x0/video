import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  ElevenLabsTtsAdapter,
  GoogleCloudTtsAdapter,
  MultiProviderAudioManager,
  PROVIDER_COMPARISON_MATRIX,
  ProviderFailureNoFallbackError,
  VOXCPM_DEFAULT_MODEL,
  VoxCpmTtsAdapter,
  buildAudioMixArgs,
  estimateVoxCpmUsage,
  getVoxCpmCapabilities,
  isVoxCpmLanguageSupported,
  selectRecommendedTtsProvider,
  validateVoxCpmEndpointUrl,
} from "../../packages/audio-engine/dist/index.js";

function makeFakeWavFetch(capture, opts = {}) {
  return async (url, init) => {
    const body = init?.body ? JSON.parse(init.body) : null;
    capture.push({ url: String(url), method: init?.method, headers: init?.headers, body });
    if (opts.onRequest) await opts.onRequest(capture.length);
    if (opts.failOnCall === capture.length) {
      return new Response("gpu worker unavailable", { status: 503 });
    }
    return new Response(
      JSON.stringify({
        audio_base64: Buffer.from(`WAV_48K:${body?.language}:${body?.text}`).toString("base64"),
        sample_rate_hz: 48000,
        gpu_seconds: 1.5,
        model_version: opts.modelVersion ?? VOXCPM_DEFAULT_MODEL,
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };
}

describe("VoxCPM2 Audio Engine Integration", () => {
  it("supports English, Arabic, and Hindi narration with 48 kHz output and configurable model version", async () => {
    const calls = [];
    const adapter = new VoxCpmTtsAdapter({
      deploymentMode: "platform_hosted",
      endpointUrl: "http://voxcpm-internal:8000",
      modelVersion: "openbmb/VoxCPM2",
      fetchImpl: makeFakeWavFetch(calls),
    });

    assert.equal(isVoxCpmLanguageSupported("English"), true);
    assert.equal(isVoxCpmLanguageSupported("Arabic"), true);
    assert.equal(isVoxCpmLanguageSupported("Hindi"), true);

    for (const [lang, text] of [
      ["en", "Deep beneath the ocean, history sleeps."],
      ["ar", "في أعماق المحيط يروي التاريخ قصته."],
      ["hi", "समुद्र की गहराइयों में इतिहास छिपा है।"],
    ]) {
      const res = await adapter.generateSpeech("internal-token-123", {
        text,
        voiceId: "voxcpm-voice-design",
        language: lang,
        voiceDescription: "Calm documentary narrator",
        deliveryInstruction: "Slow cinematic pacing",
      });
      assert.equal(res.provider, "voxcpm");
      assert.equal(res.sampleRateHz, 48000);
      assert.equal(res.modelVersion, "openbmb/VoxCPM2");
      assert.equal(res.isMock, false);
      assert.equal(res.telemetry?.gpuSeconds, 1.5);
      assert.ok((res.telemetry?.platformCreditsEstimate ?? 0) >= 1);
    }

    assert.equal(calls.length, 3);
    assert.deepEqual(
      calls.map((c) => c.body.language),
      ["en", "ar", "hi"],
    );
    assert.equal(calls[0].headers.Authorization, "Bearer internal-token-123");
  });

  it("preserves consistent voice profile across scenes and supports single-scene regeneration", async () => {
    const calls = [];
    const vox = new VoxCpmTtsAdapter({
      deploymentMode: "platform_hosted",
      endpointUrl: "http://voxcpm-internal:8000",
      fetchImpl: makeFakeWavFetch(calls),
    });
    const manager = new MultiProviderAudioManager([vox]);

    const segments = [
      { segmentNumber: 1, sceneNumber: 1, text: "Scene one narration.", voiceId: "ignored" },
      { segmentNumber: 2, sceneNumber: 2, text: "Scene two narration.", voiceId: "ignored" },
      { segmentNumber: 3, sceneNumber: 3, text: "Scene three narration.", voiceId: "ignored" },
    ];

    const projectVoiceConfig = {
      voiceId: "voxcpm-narrator-doc",
      language: "en",
      voiceDescription: "Crisp science explainer voice",
      speakingRate: 1.05,
    };

    const full = await manager.synthesizeSegments({
      providerId: "voxcpm",
      apiKey: "internal-token",
      projectVoiceConfig,
      segments,
    });
    assert.equal(full.length, 3);
    assert.equal(full.every((s) => s.voiceId === "voxcpm-narrator-doc" && s.regenerated === false), true);
    assert.equal(calls.every((c) => c.body.voice_description === "Crisp science explainer voice"), true);

    const regen = await manager.synthesizeSegments({
      providerId: "voxcpm",
      apiKey: "internal-token",
      projectVoiceConfig,
      targetSceneNumbers: [2],
      segments,
    });
    assert.equal(regen.length, 1);
    assert.equal(regen[0].sceneNumber, 2);
    assert.equal(regen[0].regenerated, true);
  });

  it("enforces voice cloning consent & authorization and rejects missing consent", async () => {
    const calls = [];
    const adapter = new VoxCpmTtsAdapter({
      deploymentMode: "platform_hosted",
      endpointUrl: "http://voxcpm-internal:8000",
      fetchImpl: makeFakeWavFetch(calls),
    });

    await assert.rejects(
      () =>
        adapter.generateSpeech("internal-token", {
          text: "Unauthorized test",
          voiceId: "voxcpm-clone",
          referenceAudio: {
            audioBase64: "UklGR...",
            mimeType: "audio/wav",
            consentConfirmed: false,
          },
        }),
      /VOICE_CLONING_CONSENT_REQUIRED/,
    );
    assert.equal(calls.length, 0);

    const ok = await adapter.generateSpeech("internal-token", {
      text: "Authorized voice test",
      voiceId: "voxcpm-clone",
      referenceAudio: {
        audioBase64: "UklGR...",
        mimeType: "audio/wav",
        consentConfirmed: true,
        authorizationStatement: "creator self-recording",
      },
    });
    assert.equal(ok.sampleRateHz, 48000);
    assert.equal(calls[0].body.voice_cloning_consent_confirmed, true);
  });

  it("never silently switches providers on failure and supports retry", async () => {
    const calls = [];
    const vox = new VoxCpmTtsAdapter({
      deploymentMode: "platform_hosted",
      endpointUrl: "http://voxcpm-internal:8000",
      fetchImpl: makeFakeWavFetch(calls, { failOnCall: 1 }),
    });
    const manager = new MultiProviderAudioManager([
      vox,
      new ElevenLabsTtsAdapter(),
      new GoogleCloudTtsAdapter(),
    ]);

    await assert.rejects(
      () =>
        manager.synthesizeSegments({
          providerId: "voxcpm",
          apiKey: "internal-token",
          segments: [{ segmentNumber: 1, sceneNumber: 1, text: "Try once.", voiceId: "voxcpm-narrator-doc" }],
        }),
      ProviderFailureNoFallbackError,
    );

    // Retry against same provider succeeds without switching voices.
    const retry = await manager.synthesizeSegments({
      providerId: "voxcpm",
      apiKey: "internal-token",
      segments: [{ segmentNumber: 1, sceneNumber: 1, text: "Try again.", voiceId: "voxcpm-narrator-doc" }],
    });
    assert.equal(retry[0].provider, "voxcpm");
  });

  it("limits concurrent GPU requests using maxConcurrency semaphore", async () => {
    let active = 0;
    let maxObserved = 0;
    const adapter = new VoxCpmTtsAdapter({
      deploymentMode: "platform_hosted",
      endpointUrl: "http://voxcpm-internal:8000",
      maxConcurrency: 2,
      fetchImpl: makeFakeWavFetch([], {
        onRequest: async () => {
          active += 1;
          maxObserved = Math.max(maxObserved, active);
          await new Promise((r) => setTimeout(r, 25));
          active -= 1;
        },
      }),
    });

    await Promise.all(
      [1, 2, 3, 4, 5].map((i) =>
        adapter.generateSpeech("internal-token", {
          text: `Line ${i}`,
          voiceId: "voxcpm-narrator-doc",
        }),
      ),
    );
    assert.equal(maxObserved <= 2, true, `Expected max concurrency <= 2, got ${maxObserved}`);
  });

  it("separates GPU cost accounting for platform-hosted vs user-owned inference", () => {
    const hosted = estimateVoxCpmUsage({ characters: 900, deploymentMode: "platform_hosted" });
    assert.equal(hosted.billedTo, "platform_credits");
    assert.ok(hosted.estimatedGpuSeconds > 0);
    assert.ok(hosted.estimatedComputeCostUsd > 0);
    assert.ok(hosted.estimatedPlatformCredits > 0);

    const own = estimateVoxCpmUsage({ characters: 900, deploymentMode: "user_owned" });
    assert.equal(own.billedTo, "user_owned_host");
    assert.equal(own.estimatedComputeCostUsd, 0);
    assert.equal(own.estimatedPlatformCredits, 0);
  });

  it("validates user-owned endpoints against SSRF and gates unsupported API-format capabilities", async () => {
    assert.equal(
      validateVoxCpmEndpointUrl("http://insecure.example.com", { deploymentMode: "user_owned" }).ok,
      false,
    );
    assert.equal(
      validateVoxCpmEndpointUrl("https://169.254.169.254/latest", { deploymentMode: "user_owned" }).ok,
      false,
    );
    assert.equal(
      validateVoxCpmEndpointUrl("https://127.0.0.1:8000", { deploymentMode: "user_owned" }).ok,
      false,
    );
    assert.equal(
      validateVoxCpmEndpointUrl("https://voxcpm.example.com", { deploymentMode: "user_owned" }).ok,
      true,
    );

    const oaiCaps = getVoxCpmCapabilities("user_owned", "openai_compatible");
    assert.equal(oaiCaps.supportsVoiceCloning, false);
    assert.equal(oaiCaps.supportsVoiceDesign, false);

    const oaiAdapter = new VoxCpmTtsAdapter({
      deploymentMode: "user_owned",
      endpointUrl: "https://voxcpm.example.com",
      apiFormat: "openai_compatible",
      fetchImpl: makeFakeWavFetch([]),
    });
    await assert.rejects(
      () =>
        oaiAdapter.generateSpeech("user-secret-xyz", {
          text: "Hello",
          voiceId: "default",
          voiceDescription: "Warm narrator",
        }),
      /VOXCPM_CAPABILITY_UNSUPPORTED/,
    );
  });

  it("passes 48 kHz sample rate cleanly to FFmpeg mix args", () => {
    const args = buildAudioMixArgs({
      narrationPath: "/tmp/vox.wav",
      musicPath: "/tmp/bg.mp3",
      outputPath: "/tmp/master_48k.wav",
      sampleRateHz: 48000,
    });
    const arIdx = args.indexOf("-ar");
    assert.ok(arIdx >= 0);
    assert.equal(args[arIdx + 1], "48000");
  });

  it("selects recommended provider explicitly and exposes honest provider comparison matrix", () => {
    const designPick = selectRecommendedTtsProvider({
      language: "ar",
      needsVoiceDesign: true,
      availableProviders: ["voxcpm", "elevenlabs", "google_tts"],
      voxCpmMode: "platform_hosted",
    });
    assert.equal(designPick.selectedProvider, "voxcpm");
    assert.equal(designPick.costMode, "platform_credits");

    const fastPick = selectRecommendedTtsProvider({
      language: "en",
      latencyPreference: "realtime",
      costPreference: "best_quality",
      availableProviders: ["voxcpm", "elevenlabs", "google_tts"],
    });
    assert.equal(fastPick.selectedProvider, "elevenlabs");

    assert.equal(PROVIDER_COMPARISON_MATRIX.some((p) => p.id === "voxcpm_hosted"), true);
    assert.equal(PROVIDER_COMPARISON_MATRIX.some((p) => p.id === "voxcpm_own"), true);

    const migration = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/202612230001_add_voxcpm_provider.sql"),
      "utf8",
    );
    assert.match(migration, /'voxcpm'/);
    assert.match(migration, /consent_verified/);
    assert.equal(
      fs.existsSync(path.resolve(process.cwd(), "docs/VOXCPM_DEPLOYMENT.md")),
      true,
    );
  });
});
