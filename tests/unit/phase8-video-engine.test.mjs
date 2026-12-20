import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildConcatListContent,
  buildNormalizeClipArgs,
  buildSrtFromSegments,
  evaluateQualityReport,
  resolveOutputDimensions,
} from "../../packages/video-engine/dist/index.js";

describe("Phase 8 video engine helpers", () => {
  it("resolves exact dimensions for all aspect ratios and resolutions", () => {
    assert.deepEqual(resolveOutputDimensions("16:9", "720p"), { width: 1280, height: 720 });
    assert.deepEqual(resolveOutputDimensions("16:9", "1080p"), { width: 1920, height: 1080 });
    assert.deepEqual(resolveOutputDimensions("9:16", "720p"), { width: 720, height: 1280 });
    assert.deepEqual(resolveOutputDimensions("9:16", "1080p"), { width: 1080, height: 1920 });
    assert.deepEqual(resolveOutputDimensions("1:1", "720p"), { width: 720, height: 720 });
    assert.deepEqual(resolveOutputDimensions("1:1", "1080p"), { width: 1080, height: 1080 });
  });

  it("builds safe FFmpeg normalize args array without shell strings", () => {
    const args = buildNormalizeClipArgs({
      inputPath: "/tmp/in.mp4",
      outputPath: "/tmp/out.mp4",
      width: 720,
      height: 1280,
      fps: 30,
    });
    assert.ok(Array.isArray(args));
    assert.ok(args.includes("libx264"));
    assert.ok(args.some((a) => a.includes("scale=720:1280") && a.includes("fps=30")));
    assert.equal(args.at(-1), "/tmp/out.mp4");
  });

  it("safely escapes single quotes in FFmpeg concat demuxer lists", () => {
    const content = buildConcatListContent(["/tmp/clip'1.mp4", "/tmp/clip2.mp4"]);
    assert.equal(content, "file '/tmp/clip'\\''1.mp4'\nfile '/tmp/clip2.mp4'");
  });

  it("generates valid SRT subtitle timestamps", () => {
    const srt = buildSrtFromSegments([
      { text: "First line", durationSeconds: 2.5 },
      { text: "Second line", durationSeconds: 4 },
    ]);
    assert.match(srt, /^1\n00:00:00,000 --> 00:00:02,500\nFirst line\n\n2\n00:00:02,500 --> 00:00:06,500\nSecond line\n$/);
  });

  it("flags quality control failures accurately", () => {
    const ok = evaluateQualityReport({
      expectedDurationSeconds: 60,
      actualDurationSeconds: 59.5,
      fileSizeBytes: 5_000_000,
      missingClipCount: 0,
      hasAudioExpected: true,
      hasAudioActual: true,
    });
    assert.equal(ok.passed, true);

    const bad = evaluateQualityReport({
      expectedDurationSeconds: 60,
      actualDurationSeconds: 20,
      fileSizeBytes: 0,
      missingClipCount: 2,
      hasAudioExpected: true,
      hasAudioActual: false,
    });
    assert.equal(bad.passed, false);
    assert.equal(bad.issues.length, 4);
  });
});
