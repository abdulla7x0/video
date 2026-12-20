import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";

const execFileAsync = promisify(execFile);

export interface ProbedMediaMetadata {
  durationSeconds: number | null;
  width: number | null;
  height: number | null;
  hasAudio: boolean;
  codecName: string | null;
}

/**
 * Extracts basic metadata using ffprobe with argument arrays (never shell strings).
 */
export async function probeMediaMetadata(localFilePath: string): Promise<ProbedMediaMetadata> {
  const { stdout } = await execFileAsync("ffprobe", [
    "-v",
    "error",
    "-print_format",
    "json",
    "-show_format",
    "-show_streams",
    localFilePath,
  ]);

  const parsed = JSON.parse(stdout) as {
    format?: { duration?: string };
    streams?: Array<{
      codec_type?: string;
      codec_name?: string;
      width?: number;
      height?: number;
    }>;
  };

  const videoStream = parsed.streams?.find((s) => s.codec_type === "video");
  const audioStream = parsed.streams?.find((s) => s.codec_type === "audio");
  const durationRaw = parsed.format?.duration ? Number(parsed.format.duration) : NaN;

  return {
    durationSeconds: Number.isFinite(durationRaw) ? durationRaw : null,
    width: videoStream?.width ?? null,
    height: videoStream?.height ?? null,
    hasAudio: Boolean(audioStream),
    codecName: videoStream?.codec_name ?? audioStream?.codec_name ?? null,
  };
}

/**
 * Generates a single JPEG thumbnail from a video file using ffmpeg.
 */
export async function generateVideoThumbnail(input: {
  localFilePath: string;
  outputPath: string;
  atSeconds?: number;
}): Promise<string> {
  await fs.mkdir(path.dirname(input.outputPath), { recursive: true });
  await execFileAsync("ffmpeg", [
    "-y",
    "-ss",
    String(Math.max(0, input.atSeconds ?? 1)),
    "-i",
    input.localFilePath,
    "-frames:v",
    "1",
    "-vf",
    "scale=640:-2",
    "-q:v",
    "4",
    input.outputPath,
  ]);
  return input.outputPath;
}

/**
 * Samples evenly spaced JPEG frames for Gemini reference style analysis (Phase 5).
 */
export async function extractSampleFrames(input: {
  localFilePath: string;
  outputDir: string;
  maxFrames?: number;
  intervalSeconds?: number;
}): Promise<string[]> {
  await fs.mkdir(input.outputDir, { recursive: true });
  const maxFrames = Math.min(Math.max(1, input.maxFrames ?? 8), 24);
  const interval = Math.max(1, input.intervalSeconds ?? 3);
  const pattern = path.join(input.outputDir, "frame-%03d.jpg");

  await execFileAsync("ffmpeg", [
    "-y",
    "-i",
    input.localFilePath,
    "-vf",
    `fps=1/${interval},scale=768:-2`,
    "-frames:v",
    String(maxFrames),
    "-q:v",
    "5",
    pattern,
  ]);

  const entries = await fs.readdir(input.outputDir);
  return entries
    .filter((name) => name.startsWith("frame-") && name.endsWith(".jpg"))
    .sort()
    .map((name) => path.join(input.outputDir, name));
}
