import type { AspectRatio } from "@ai-video-studio/shared-types";

export interface ImageGenerationRequest {
  modelId: string;
  prompt: string;
  aspectRatio: AspectRatio;
  referenceImageUrls?: string[];
}

export interface ImageGenerationResult {
  provider: string;
  modelId: string;
  imageUrl: string;
  mimeType: string;
}

/**
 * Provider-agnostic image generation interface.
 */
export interface ImageGenerationProvider {
  readonly providerId: string;
  generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult>;
}

export * from "./adapter";
