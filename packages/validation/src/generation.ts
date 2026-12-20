import { z } from "zod";
import type { VideoModelCapabilities } from "@ai-video-studio/shared-types";

export const studioSlugSchema = z.enum([
  "stickman",
  "documentary",
  "pixel-3d",
  "roblox-story",
  "photorealistic-3d",
  "cinematic-documentary",
  "2d-animation",
]);

export const durationOptionSecondsSchema = z.union([
  z.literal(15),
  z.literal(30),
  z.literal(60),
  z.literal(90),
  z.literal(180),
  z.literal(300),
]);

export const aspectRatioSchema = z.enum(["9:16", "16:9", "1:1"]);
export const resolutionSchema = z.enum(["720p", "1080p"]);
export const musicMoodSchema = z.enum(["none", "cinematic", "energetic", "ambient"]);
export const generationQualitySchema = z.enum(["standard", "high"]);

export const outputSettingsSchema = z.object({
  durationSeconds: durationOptionSecondsSchema,
  aspectRatio: aspectRatioSchema,
  resolution: resolutionSchema,
  language: z.string().min(2).max(16).default("en"),
  voiceId: z.string().min(1).max(128).optional(),
  music: musicMoodSchema.default("cinematic"),
  subtitles: z.boolean().default(true),
  quality: generationQualitySchema.default("standard"),
});

export const generationRequestSchema = z.object({
  studio: studioSlugSchema,
  title: z.string().trim().min(3).max(120),
  prompt: z.string().trim().min(10).max(4000),
  referenceIds: z.array(z.string().uuid()).max(10).default([]),
  settings: outputSettingsSchema,
  generationMode: z.literal("automatic").default("automatic"),
  idempotencyKey: z.string().trim().min(8).max(128),
});

export type GenerationRequestInput = z.infer<typeof generationRequestSchema>;

export interface CapabilityValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateSettingsAgainstModelCapabilities(
  settings: {
    durationSeconds: number;
    aspectRatio: "9:16" | "16:9" | "1:1";
    resolution: "720p" | "1080p";
    hasVideoReference?: boolean;
    hasImageReference?: boolean;
  },
  capabilities: VideoModelCapabilities,
): CapabilityValidationResult {
  const errors: string[] = [];

  if (!capabilities.supportedRatios.includes(settings.aspectRatio)) {
    errors.push(
      `Aspect ratio ${settings.aspectRatio} is not supported by model ${capabilities.modelId}.`,
    );
  }

  if (!capabilities.supportedResolutions.includes(settings.resolution)) {
    errors.push(
      `Resolution ${settings.resolution} is not supported by model ${capabilities.modelId}.`,
    );
  }

  if (settings.hasVideoReference && !capabilities.videoReferences) {
    errors.push(`Model ${capabilities.modelId} does not support video references.`);
  }

  if (settings.hasImageReference && !capabilities.imageToVideo) {
    errors.push(`Model ${capabilities.modelId} does not support image-to-video references.`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
