import type {
  AspectRatio,
  Resolution,
  VideoModelCapabilities,
} from "@ai-video-studio/shared-types";

export interface VideoGenerationRequest {
  modelId: string;
  prompt: string;
  durationSeconds: number;
  aspectRatio: AspectRatio;
  resolution: Resolution;
  referenceImageUrl?: string;
  referenceVideoUrl?: string;
  webhookUrl?: string;
}

export interface VideoGenerationSubmission {
  provider: string;
  modelId: string;
  providerRequestId: string;
  status: "queued" | "in_progress";
}

/**
 * Provider-agnostic video generation interface.
 * Concrete fal.ai implementation and live capability registry are scheduled for Phase 6.
 */
export interface VideoGenerationProvider {
  readonly providerId: string;
  listCapabilities(): Promise<VideoModelCapabilities[]>;
  submitVideoJob(request: VideoGenerationRequest): Promise<VideoGenerationSubmission>;
  cancelVideoJob(providerRequestId: string): Promise<void>;
}
