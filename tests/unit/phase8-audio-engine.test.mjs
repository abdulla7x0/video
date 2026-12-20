import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ElevenLabsTtsAdapter,
  GoogleCloudTtsAdapter,
  MockTtsAdapter,
  MultiProviderAudioManager,
  ProviderFailureNoFallbackError,
  buildAudioMixArgs,
  findMissingNarrationSegments,
  runAudioQualityChecks,
} from "../../packages/audio-engine/dist/index.js";

describe("Phase 8 — Multi-Provider Audio Engine", () => {
  it("guards against missing API keys on ElevenLabs and Google Cloud TTS", async () => {
    const el = new ElevenLabsTtsAdapter();
    const gtts = new GoogleCloudTtsAdapter();
    await assert.rejects(() => el.listVoices(""), /ELEVENLABS_KEY_MISSING/);
    await assert.rejects(() => gtts.listVoices(""), /GOOGLE_TTS_KEY_MISSING/);
  });

  it("synthesizes segments with clearly marked MockTtsAdapter (isMock: true)", async () => {
    const manager = new MultiProviderAudioManager([
      new ElevenLabsTtsAdapter(),
      new GoogleCloudTtsAdapter(),
      new MockTtsAdapter(),
    ]);
    const out = await manager.synthesizeSegments({
      providerId: "mock",
      apiKey: "",
      segments: [
        { segmentNumber: 1, sceneNumber: 1, text: "First line.", voiceId: "mock-narrator-en" },
        { segmentNumber: 2, sceneNumber: 2, text: "Second line.", voiceId: "mock-narrator-en" },
      ],
    });
    assert.equal(out.length, 2);
    assert.equal(out.every((s) => s.isMock === true), true);
  });

  it("never silently switches providers when the chosen provider fails", async () => {
    const manager = new MultiProviderAudioManager([
      new ElevenLabsTtsAdapter(),
      new GoogleCloudTtsAdapter(),
      new MockTtsAdapter(),
    ]);
    await assert.rejects(
      () =>
        manager.synthesizeSegments({
          providerId: "elevenlabs",
          apiKey: "",
          segments: [{ segmentNumber: 1, sceneNumber: 1, text: "Hello", voiceId: "voice-1" }],
        }),
      ProviderFailureNoFallbackError,
    );
  });

  it("builds safe shell-free FFmpeg stem mix args with ducking, fade-out, and -14 LUFS", () => {
    const args = buildAudioMixArgs({
      narrationPath: "/tmp/narration.wav",
      musicPath: "/tmp/music.mp3",
      sfxPaths: ["/tmp/whoosh.wav"],
      outputPath: "/tmp/master.wav",
      totalDurationSeconds: 60,
      fadeOutSeconds: 3,
    });
    assert.equal(Array.isArray(args), true);
    assert.ok(args.includes("-filter_complex"));
    const fc = args[args.indexOf("-filter_complex") + 1];
    assert.match(fc, /sidechaincompress/);
    assert.match(fc, /afade=t=out:st=57:d=3/);
    assert.match(fc, /loudnorm=I=-14/);
    assert.match(fc, /amix=inputs=3/);
  });

  it("detects missing segments, loudness drift, and peak clipping in audio QC", () => {
    assert.deepEqual(findMissingNarrationSegments(4, [1, 3, 4]), [2]);
    const bad = runAudioQualityChecks({
      expectedSegments: 3,
      completedSegments: [1, 3],
      integratedLufs: -21,
      truePeakDbtp: -0.2,
      targetDurationSeconds: 60,
      actualDurationSeconds: 50,
    });
    assert.equal(bad.passed, false);
    assert.deepEqual(bad.missingSegments, [2]);
    assert.equal(bad.issues.length, 4);

    const good = runAudioQualityChecks({
      expectedSegments: 2,
      completedSegments: [1, 2],
      integratedLufs: -14.2,
      truePeakDbtp: -1.5,
      targetDurationSeconds: 60,
      actualDurationSeconds: 59,
    });
    assert.equal(good.passed, true);
  });
});
