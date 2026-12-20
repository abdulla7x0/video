import type {
  AspectRatio,
  Resolution,
  VideoModelCapabilities,
} from "@ai-video-studio/shared-types";

export interface ModelSelectionRequirements {
  preferredModelId?: string;
  aspectRatio: AspectRatio;
  resolution: Resolution;
  needsImageToVideo?: boolean;
  needsVideoReferences?: boolean;
  needsNativeAudio?: boolean;
}

/**
 * Default configurable video model catalog.
 * Provider model IDs and per-second rates change over time; override these via
 * configuration/admin settings rather than treating them as permanent dependencies.
 */
export const DEFAULT_VIDEO_MODEL_CAPABILITIES: readonly VideoModelCapabilities[] = [
  {
    modelId: "fal-ai/kling-video/v1.6/standard/text-to-video",
    provider: "fal",
    textToVideo: true,
    imageToVideo: false,
    videoReferences: false,
    nativeAudio: false,
    supportedRatios: ["16:9", "9:16", "1:1"],
    supportedResolutions: ["720p"],
    maxDurationSeconds: 10,
    costPerSecondUsd: 0.3,
  },
  {
    modelId: "fal-ai/kling-video/v1.6/standard/image-to-video",
    provider: "fal",
    textToVideo: false,
    imageToVideo: true,
    videoReferences: false,
    nativeAudio: false,
    supportedRatios: ["16:9", "9:16", "1:1"],
    supportedResolutions: ["720p", "1080p"],
    maxDurationSeconds: 10,
    costPerSecondUsd: 0.35,
  },
  {
    modelId: "fal-ai/veo2",
    provider: "fal",
    textToVideo: true,
    imageToVideo: false,
    videoReferences: false,
    nativeAudio: false,
    supportedRatios: ["16:9", "9:16"],
    supportedResolutions: ["720p", "1080p"],
    maxDurationSeconds: 8,
    costPerSecondUsd: 0.4,
  },
] as const;

export class ModelCapabilityRegistry {
  private readonly models = new Map<string, VideoModelCapabilities>();

  constructor(initialModels: readonly VideoModelCapabilities[] = DEFAULT_VIDEO_MODEL_CAPABILITIES) {
    for (const model of initialModels) {
      this.models.set(model.modelId, model);
    }
  }

  register(capabilities: VideoModelCapabilities): void {
    this.models.set(capabilities.modelId, capabilities);
  }

  get(modelId: string): VideoModelCapabilities | undefined {
    return this.models.get(modelId);
  }

  list(provider?: string): VideoModelCapabilities[] {
    const all = Array.from(this.models.values());
    return provider ? all.filter((m) => m.provider === provider) : all;
  }

  selectModel(req: ModelSelectionRequirements): VideoModelCapabilities | undefined {
    if (req.preferredModelId) {
      const preferred = this.models.get(req.preferredModelId);
      if (preferred && this.matchesRequirements(preferred, req)) {
        return preferred;
      }
      return undefined;
    }

    const candidates = this.list().filter((model) => this.matchesRequirements(model, req));
    candidates.sort(
      (a, b) => (a.costPerSecondUsd ?? Number.POSITIVE_INFINITY) - (b.costPerSecondUsd ?? Number.POSITIVE_INFINITY),
    );
    return candidates[0];
  }

  estimateVideoCostUsd(modelId: string, durationSeconds: number): number {
    const model = this.models.get(modelId);
    if (!model) {
      throw new Error(`Unknown model ID in capability registry: ${modelId}`);
    }
    if (durationSeconds <= 0) {
      throw new Error("durationSeconds must be greater than 0");
    }
    return (model.costPerSecondUsd ?? 0.35) * durationSeconds;
  }

  private matchesRequirements(
    model: VideoModelCapabilities,
    req: ModelSelectionRequirements,
  ): boolean {
    if (!model.supportedRatios.includes(req.aspectRatio)) return false;
    if (!model.supportedResolutions.includes(req.resolution)) return false;
    if (req.needsImageToVideo && !model.imageToVideo) return false;
    if (!req.needsImageToVideo && !model.textToVideo && !req.needsVideoReferences) return false;
    if (req.needsVideoReferences && !model.videoReferences) return false;
    if (req.needsNativeAudio && !model.nativeAudio) return false;
    return true;
  }
}
