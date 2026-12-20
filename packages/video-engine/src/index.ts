import type { AspectRatio, Resolution } from "@ai-video-studio/shared-types";

export interface SceneClipInput {
  sceneNumber: number;
  storageKey: string;
  durationSeconds: number;
}

export interface AudioMixInput {
  voiceoverStorageKey?: string;
  musicStorageKey?: string;
  musicVolumeDb?: number;
}

export interface SubtitleOptions {
  enabled: boolean;
  srtStorageKey?: string;
  language?: string;
}

export interface RenderJobRequest {
  renderJobId: string;
  userId: string;
  projectId: string;
  clips: SceneClipInput[];
  audio: AudioMixInput;
  subtitles: SubtitleOptions;
  output: {
    aspectRatio: AspectRatio;
    resolution: Resolution;
    fps: number;
    format: "mp4";
  };
}

export interface QualityControlReport {
  passed: boolean;
  expectedDurationSeconds: number;
  actualDurationSeconds: number | null;
  fileSizeBytes: number;
  issues: string[];
}

export interface RenderJobResult {
  renderJobId: string;
  outputStorageKey: string;
  thumbnailStorageKey: string;
  durationSeconds: number;
  fileSizeBytes: number;
  qualityReport: QualityControlReport;
}

/**
 * Container-based FFmpeg rendering contract.
 * Never execute FFmpeg inside a Next.js API route or short-lived serverless function.
 */
export interface VideoRenderEngine {
  render(request: RenderJobRequest): Promise<RenderJobResult>;
}

export function resolveOutputDimensions(
  aspectRatio: AspectRatio,
  resolution: Resolution,
): { width: number; height: number } {
  const shortSide = resolution === "1080p" ? 1080 : 720;
  switch (aspectRatio) {
    case "16:9":
      return { width: resolution === "1080p" ? 1920 : 1280, height: shortSide };
    case "9:16":
      return { width: shortSide, height: resolution === "1080p" ? 1920 : 1280 };
    case "1:1":
      return { width: shortSide, height: shortSide };
  }
}

export function buildNormalizeClipArgs(input: {
  inputPath: string;
  outputPath: string;
  width: number;
  height: number;
  fps: number;
}): string[] {
  const scaleFilter = `scale=${input.width}:${input.height}:force_original_aspect_ratio=increase,crop=${input.width}:${input.height},fps=${input.fps},format=yuv420p`;

  return [
    "-y",
    "-i",
    input.inputPath,
    "-vf",
    scaleFilter,
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "22",
    "-an",
    "-movflags",
    "+faststart",
    input.outputPath,
  ];
}

export function buildConcatListContent(clipPaths: readonly string[]): string {
  return clipPaths
    .map((filePath) => `file '${filePath.replace(/'/g, "'\\''")}'`)
    .join("\n");
}

function formatSrtTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = Math.floor(safe % 60);
  const millis = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
}

export interface TimedSubtitleSegment {
  text: string;
  durationSeconds: number;
}

export function buildSrtFromSegments(segments: readonly TimedSubtitleSegment[]): string {
  let cursor = 0;
  const blocks: string[] = [];

  segments.forEach((seg, index) => {
    const cleanText = seg.text.trim();
    const duration = Math.max(0.5, seg.durationSeconds);
    const start = cursor;
    const end = cursor + duration;
    cursor = end;

    if (!cleanText) return;
    blocks.push(
      `${blocks.length + 1}\n${formatSrtTimestamp(start)} --> ${formatSrtTimestamp(end)}\n${cleanText}`,
    );
    void index;
  });

  return blocks.join("\n\n") + (blocks.length > 0 ? "\n" : "");
}

export function evaluateQualityReport(input: {
  expectedDurationSeconds: number;
  actualDurationSeconds: number | null;
  fileSizeBytes: number;
  missingClipCount: number;
  hasAudioExpected: boolean;
  hasAudioActual: boolean;
  durationToleranceSeconds?: number;
}): QualityControlReport {
  const issues: string[] = [];
  const tolerance = input.durationToleranceSeconds ?? Math.max(3, input.expectedDurationSeconds * 0.15);

  if (input.missingClipCount > 0) {
    issues.push(`Missing ${input.missingClipCount} scene clip(s).`);
  }
  if (input.fileSizeBytes <= 0) {
    issues.push("Rendered output file is empty.");
  }
  if (input.actualDurationSeconds === null || input.actualDurationSeconds <= 0) {
    issues.push("Could not determine valid output duration.");
  } else if (Math.abs(input.actualDurationSeconds - input.expectedDurationSeconds) > tolerance) {
    issues.push(
      `Output duration (${input.actualDurationSeconds.toFixed(1)}s) deviates from expected (${input.expectedDurationSeconds.toFixed(1)}s) beyond tolerance (${tolerance.toFixed(1)}s).`,
    );
  }
  if (input.hasAudioExpected && !input.hasAudioActual) {
    issues.push("Expected audio track is missing from final rendered MP4.");
  }

  return {
    passed: issues.length === 0,
    expectedDurationSeconds: input.expectedDurationSeconds,
    actualDurationSeconds: input.actualDurationSeconds,
    fileSizeBytes: input.fileSizeBytes,
    issues,
  };
}
