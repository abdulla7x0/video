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

export interface VideoJobStatusResult {
  provider: string;
  modelId: string;
  providerRequestId: string;
  status: "queued" | "in_progress" | "completed" | "failed";
  errorMessage?: string;
}

export interface VideoJobOutput {
  provider: string;
  modelId: string;
  providerRequestId: string;
  videoUrl: string;
  contentType?: string;
  fileSizeBytes?: number;
}

/**
 * Provider-agnostic video generation interface.
 */
export interface VideoGenerationProvider {
  readonly providerId: string;
  listCapabilities(): Promise<VideoModelCapabilities[]>;
  submitVideoJob(request: VideoGenerationRequest): Promise<VideoGenerationSubmission>;
  getVideoJobStatus(modelId: string, providerRequestId: string): Promise<VideoJobStatusResult>;
  getVideoJobResult(modelId: string, providerRequestId: string): Promise<VideoJobOutput>;
  cancelVideoJob(providerRequestId: string, modelId?: string): Promise<void>;
}

export * from "./adapter";
