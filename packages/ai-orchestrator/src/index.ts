import type { JobStatus, PipelineStage } from "@ai-video-studio/shared-types";

export const PRODUCTION_PIPELINE_STAGES: readonly PipelineStage[] = [
  "reference_analysis",
  "creative_direction",
  "scriptwriting",
  "storyboarding",
  "asset_generation",
  "video_generation",
  "audio_generation",
  "video_assembly",
  "quality_control",
  "export",
] as const;

export const ALLOWED_JOB_TRANSITIONS: Readonly<Record<JobStatus, readonly JobStatus[]>> = {
  queued: ["analyzing", "scripting", "cancelled", "failed"],
  analyzing: ["scripting", "retrying", "cancelled", "failed"],
  scripting: ["storyboarding", "retrying", "cancelled", "failed"],
  storyboarding: ["generating_assets", "generating_scenes", "retrying", "cancelled", "failed"],
  generating_assets: ["generating_scenes", "retrying", "cancelled", "failed"],
  generating_scenes: ["generating_audio", "assembling", "retrying", "cancelled", "failed"],
  generating_audio: ["assembling", "retrying", "cancelled", "failed"],
  assembling: ["quality_check", "retrying", "cancelled", "failed"],
  quality_check: ["completed", "needs_review", "retrying", "failed"],
  retrying: [
    "analyzing",
    "scripting",
    "storyboarding",
    "generating_assets",
    "generating_scenes",
    "generating_audio",
    "assembling",
    "quality_check",
    "cancelled",
    "failed",
  ],
  needs_review: ["completed", "retrying", "failed", "cancelled"],
  completed: [],
  cancelled: [],
  failed: ["retrying"],
};

export function canTransitionJobStatus(from: JobStatus, to: JobStatus): boolean {
  return ALLOWED_JOB_TRANSITIONS[from].includes(to);
}

export interface StageContext {
  generationJobId: string;
  projectId: string;
  userId: string;
  attempt: number;
}

export interface StageResult<TOutput> {
  stage: PipelineStage;
  status: "succeeded" | "retryable_failure" | "permanent_failure";
  output?: TOutput;
  errorMessage?: string;
}

export * from "./intelligence";
export * from "./webhooks";
export * from "./platform-lifecycle";
export * from "./queue-contract";
export * from "./worker-callback";
