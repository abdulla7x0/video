import type { AspectRatio } from "@ai-video-studio/shared-types";
import { ProviderApiError } from "../errors";
import type {
  ImageGenerationProvider,
  ImageGenerationRequest,
  ImageGenerationResult,
} from "./index";

export interface FalImageProviderConfig {
  apiKey: string;
  apiBaseUrl?: string;
}

interface FalImageResponse {
  images?: Array<{
    url?: string;
    content_type?: string;
  }>;
  detail?: string;
}

const DEFAULT_FAL_RUN_BASE = "https://fal.run";

function mapAspectRatioToImageSize(ratio: AspectRatio): string {
  switch (ratio) {
    case "9:16":
      return "portrait_16_9";
    case "16:9":
      return "landscape_16_9";
    case "1:1":
      return "square_hd";
  }
}

/**
 * Real fal.ai REST adapter for reference images and scene assets.
 */
export class FalImageProvider implements ImageGenerationProvider {
  readonly providerId = "fal-image";
  private readonly apiKey: string;
  private readonly apiBaseUrl: string;

  constructor(config: FalImageProviderConfig) {
    if (!config.apiKey || !config.apiKey.trim()) {
      throw new ProviderApiError(
        "fal-image",
        "FAL_KEY is required to initialize FalImageProvider.",
        { retryable: false },
      );
    }
    this.apiKey = config.apiKey.trim();
    this.apiBaseUrl = (config.apiBaseUrl?.trim() || DEFAULT_FAL_RUN_BASE).replace(/\/$/, "");
  }

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const modelId = request.modelId || "fal-ai/flux/schnell";
    const url = `${this.apiBaseUrl}/${modelId}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Key ${this.apiKey}`,
        },
        body: JSON.stringify({
          prompt: request.prompt,
          image_size: mapAspectRatioToImageSize(request.aspectRatio),
          num_images: 1,
        }),
        signal: controller.signal,
      });

      const body = (await response.json().catch(() => ({}))) as FalImageResponse;
      const firstImage = body.images?.[0];

      if (!response.ok || !firstImage?.url) {
        const retryable = response.status === 429 || response.status >= 500;
        throw new ProviderApiError(
          "fal-image",
          body.detail || `fal.ai image generation failed with HTTP ${response.status}.`,
          { statusCode: response.status, retryable },
        );
      }

      return {
        provider: this.providerId,
        modelId,
        imageUrl: firstImage.url,
        mimeType: firstImage.content_type || "image/jpeg",
      };
    } catch (error) {
      if (error instanceof ProviderApiError) throw error;
      throw new ProviderApiError("fal-image", `Image generation failed: ${String(error)}`, {
        retryable: true,
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
    }
  }
}
