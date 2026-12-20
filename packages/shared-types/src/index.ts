export type StudioSlug =
  | "stickman"
  | "documentary"
  | "pixel-3d"
  | "roblox-story"
  | "photorealistic-3d"
  | "cinematic-documentary"
  | "2d-animation";

export type UserRole = "user" | "admin" | "super_admin";
export type AccountStatus = "active" | "suspended" | "deleted";

export type DurationOptionSeconds = 15 | 30 | 60 | 90 | 180 | 300;
export type AspectRatio = "9:16" | "16:9" | "1:1";
export type Resolution = "720p" | "1080p";
export type MusicMood = "none" | "cinematic" | "energetic" | "ambient";
export type GenerationQuality = "standard" | "high";
export type GenerationMode = "automatic";

export interface OutputSettings {
  durationSeconds: DurationOptionSeconds;
  aspectRatio: AspectRatio;
  resolution: Resolution;
  language: string;
  voiceId?: string;
  music: MusicMood;
  subtitles: boolean;
  quality: GenerationQuality;
}

export type JobStatus =
  | "queued"
  | "analyzing"
  | "scripting"
  | "storyboarding"
  | "generating_assets"
  | "generating_scenes"
  | "generating_audio"
  | "assembling"
  | "quality_check"
  | "completed"
  | "retrying"
  | "needs_review"
  | "cancelled"
  | "failed";

export type PipelineStage =
  | "reference_analysis"
  | "creative_direction"
  | "scriptwriting"
  | "storyboarding"
  | "asset_generation"
  | "video_generation"
  | "audio_generation"
  | "video_assembly"
  | "quality_control"
  | "export";

export interface VideoModelCapabilities {
  modelId: string;
  provider: string;
  textToVideo: boolean;
  imageToVideo: boolean;
  videoReferences: boolean;
  nativeAudio: boolean;
  supportedRatios: AspectRatio[];
  supportedResolutions: Resolution[];
  maxDurationSeconds: number;
  costPerSecondUsd?: number;
}

export interface StyleProfileAnalysis {
  visualStyle: string;
  cameraLanguage: string[];
  colorPalette: string[];
  editing: {
    pace: "slow" | "medium" | "fast";
    transitions: string;
  };
  characters: string[];
  environment: string[];
  audioStyle: string;
}

export interface EnvReadinessReport {
  nodeEnv: string;
  groups: {
    app: boolean;
    supabase: boolean;
    gemini: boolean;
    fal: boolean;
    audio: boolean;
    r2: boolean;
    inngest: boolean;
    stripe: boolean;
    security: boolean;
    sentry: boolean;
  };
  missingRequiredForProduction: string[];
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
