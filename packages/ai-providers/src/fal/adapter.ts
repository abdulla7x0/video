import type { VideoModelCapabilities } from "@ai-video-studio/shared-types";
import { ProviderApiError } from "../errors";
import { ModelCapabilityRegistry } from "../registry";
import type {
  VideoGenerationProvider,
  VideoGenerationRequest,
  VideoGenerationSubmission,
  VideoJobOutput,
  VideoJobStatusResult,
} from "./index";

export interface FalProviderConfig {
  apiKey: string;
  queueBaseUrl?: string;
  registry?: ModelCapabilityRegistry;
}

interface FalQueueSubmitResponse {
  request_id?: string;
  status?: string;
  detail?: string;
}

interface FalQueueStatusResponse {
  status?: "IN_QUEUE" | "IN_PROGRESS" | "COMPLETED" | string;
  error?: string;
}

interface FalQueueResultResponse {
  video?: {
    url?: string;
    content_type?: string;
    file_size?: number;
  };
  error?: string;
  detail?: string;
}

const DEFAULT_FAL_QUEUE_BASE = "https://queue.fal.run";

/**
 * Real fal.ai Queue REST adapter for asynchronous video generation.
 * Validates inputs against ModelCapabilityRegistry before submitting jobs.
 */
export class FalVideoProvider implements VideoGenerationProvider {
  readonly providerId = "fal";
  private readonly apiKey: string;
  private readonly queueBaseUrl: string;
  private readonly registry: ModelCapabilityRegistry;

  constructor(config: FalProviderConfig) {
    if (!config.apiKey || !config.apiKey.trim()) {
      throw new ProviderApiError("fal", "FAL_KEY is required to initialize FalVideoProvider.", {
        retryable: false,
      });
    }
    this.apiKey = config.apiKey.trim();
    this.queueBaseUrl = (config.queueBaseUrl?.trim() || DEFAULT_FAL_QUEUE_BASE).replace(/\/$/, "");
    this.registry = config.registry ?? new ModelCapabilityRegistry();
  }

  async listCapabilities(): Promise<VideoModelCapabilities[]> {
    return this.registry.list(this.providerId);
  }

  async submitVideoJob(request: VideoGenerationRequest): Promise<VideoGenerationSubmission> {
    const capabilities = this.registry.get(request.modelId);
    if (!capabilities) {
      throw new ProviderApiError(
        "fal",
        `Model ${request.modelId} is not registered in ModelCapabilityRegistry.`,
        { retryable: false },
      );
    }

    if (!capabilities.supportedRatios.includes(request.aspectRatio)) {
      throw new ProviderApiError(
        "fal",
        `Aspect ratio ${request.aspectRatio} is not supported by ${request.modelId}.`,
        { retryable: false },
      );
    }

    if (!capabilities.supportedResolutions.includes(request.resolution)) {
      throw new ProviderApiError(
        "fal",
        `Resolution ${request.resolution} is not supported by ${request.modelId}.`,
        { retryable: false },
      );
    }

    if (request.referenceImageUrl && !capabilities.imageToVideo) {
      throw new ProviderApiError(
        "fal",
        `Model ${request.modelId} does not support image-to-video inputs.`,
        { retryable: false },
      );
    }

    if (request.referenceVideoUrl && !capabilities.videoReferences) {
      throw new ProviderApiError(
        "fal",
        `Model ${request.modelId} does not support video reference inputs.`,
        { retryable: false },
      );
    }

    const duration = Math.min(request.durationSeconds, capabilities.maxDurationSeconds);
    const submitUrl = new URL(`${this.queueBaseUrl}/${request.modelId}`);
    if (request.webhookUrl) {
      submitUrl.searchParams.set("fal_webhook", request.webhookUrl);
    }

    const payload: Record<string, unknown> = {
      prompt: request.prompt,
      aspect_ratio: request.aspectRatio,
      duration: String(duration),
    };
    if (request.referenceImageUrl) payload.image_url = request.referenceImageUrl;
    if (request.referenceVideoUrl) payload.video_url = request.referenceVideoUrl;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);

    try {
      const response = await fetch(submitUrl.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Key ${this.apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const body = (await response.json().catch(() => ({}))) as FalQueueSubmitResponse;
      if (!response.ok || !body.request_id) {
        const retryable = response.status === 429 || response.status >= 500;
        throw new ProviderApiError(
          "fal",
          body.detail || `fal.ai queue submission failed with HTTP ${response.status}.`,
          { statusCode: response.status, retryable },
        );
      }

      return {
        provider: this.providerId,
        modelId: request.modelId,
        providerRequestId: body.request_id,
        status: body.status === "IN_PROGRESS" ? "in_progress" : "queued",
      };
    } catch (error) {
      if (error instanceof ProviderApiError) throw error;
      throw new ProviderApiError("fal", `fal.ai request failed: ${String(error)}`, {
        retryable: true,
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  async getVideoJobStatus(modelId: string, providerRequestId: string): Promise<VideoJobStatusResult> {
    const statusUrl = `${this.queueBaseUrl}/${modelId}/requests/${encodeURIComponent(providerRequestId)}/status`;
    const response = await fetch(statusUrl, {
      headers: { Authorization: `Key ${this.apiKey}` },
    });

    const body = (await response.json().catch(() => ({}))) as FalQueueStatusResponse;
    if (!response.ok) {
      throw new ProviderApiError(
        "fal",
        `fal.ai status check failed with HTTP ${response.status}.`,
        { statusCode: response.status, retryable: response.status === 429 || response.status >= 500 },
      );
    }

    const mapped =
      body.status === "COMPLETED"
        ? "completed"
        : body.status === "IN_PROGRESS"
          ? "in_progress"
          : body.status === "IN_QUEUE"
            ? "queued"
            : body.error
              ? "failed"
              : "in_progress";

    return {
      provider: this.providerId,
      modelId,
      providerRequestId,
      status: mapped,
      errorMessage: body.error,
    };
  }

  async getVideoJobResult(modelId: string, providerRequestId: string): Promise<VideoJobOutput> {
    const resultUrl = `${this.queueBaseUrl}/${modelId}/requests/${encodeURIComponent(providerRequestId)}`;
    const response = await fetch(resultUrl, {
      headers: { Authorization: `Key ${this.apiKey}` },
    });

    const body = (await response.json().catch(() => ({}))) as FalQueueResultResponse;
    if (!response.ok || !body.video?.url) {
      throw new ProviderApiError(
        "fal",
        body.error || body.detail || `fal.ai result fetch failed with HTTP ${response.status}.`,
        { statusCode: response.status, retryable: response.status === 429 || response.status >= 500 },
      );
    }

    return {
      provider: this.providerId,
      modelId,
      providerRequestId,
      videoUrl: body.video.url,
      contentType: body.video.content_type,
      fileSizeBytes: body.video.file_size,
    };
  }

  async cancelVideoJob(providerRequestId: string, modelId?: string): Promise<void> {
    if (!modelId) {
      throw new ProviderApiError("fal", "modelId is required to cancel a fal.ai queue request.", {
        retryable: false,
      });
    }
    const cancelUrl = `${this.queueBaseUrl}/${modelId}/requests/${encodeURIComponent(providerRequestId)}/cancel`;
    const response = await fetch(cancelUrl, {
      method: "PUT",
      headers: { Authorization: `Key ${this.apiKey}` },
    });
    if (!response.ok && response.status !== 404) {
      throw new ProviderApiError(
        "fal",
        `fal.ai cancel request failed with HTTP ${response.status}.`,
        { statusCode: response.status, retryable: response.status >= 500 },
      );
    }
  }
}
