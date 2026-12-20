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

export interface RenderJobResult {
  renderJobId: string;
  outputStorageKey: string;
  thumbnailStorageKey: string;
  durationSeconds: number;
  fileSizeBytes: number;
}

/**
 * Container-based FFmpeg rendering contract.
 * Actual FFmpeg assembly execution is implemented in Phase 8 inside `apps/worker`.
 * Never execute FFmpeg inside a Next.js API route or short-lived serverless function.
 */
export interface VideoRenderEngine {
  render(request: RenderJobRequest): Promise<RenderJobResult>;
}
