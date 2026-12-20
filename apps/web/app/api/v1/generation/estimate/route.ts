import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { calculateRequiredCredits } from "@ai-video-studio/billing";
import {
  aspectRatioSchema,
  resolutionSchema,
  durationOptionSecondsSchema,
  validateSettingsAgainstModelCapabilities,
} from "@ai-video-studio/validation";
import { getModelRegistry } from "@/lib/ai/providers";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const estimateRequestSchema = z.object({
  preferredModelId: z.string().min(1).optional(),
  durationSeconds: durationOptionSecondsSchema,
  aspectRatio: aspectRatioSchema,
  resolution: resolutionSchema,
  hasImageReference: z.boolean().default(false),
  hasVideoReference: z.boolean().default(false),
  voiceover: z.boolean().default(true),
  quality: z.enum(["standard", "high"]).default("standard"),
});

/**
 * Estimates production cost and required credits against ModelCapabilityRegistry.
 * Rates are illustrative defaults until calibrated against live provider contracts.
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`est:${ip}`, { limit: 60, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Rate limit exceeded." } },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } },
      { status: 400 },
    );
  }

  const parsed = estimateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid estimate request.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const registry = getModelRegistry();
  const model = registry.selectModel({
    preferredModelId: parsed.data.preferredModelId,
    aspectRatio: parsed.data.aspectRatio,
    resolution: parsed.data.resolution,
    needsImageToVideo: parsed.data.hasImageReference,
    needsVideoReferences: parsed.data.hasVideoReference,
  });

  if (!model) {
    return NextResponse.json(
      {
        error: {
          code: "NO_COMPATIBLE_MODEL",
          message: "No registered video model supports the requested combination of settings.",
        },
      },
      { status: 422 },
    );
  }

  const capCheck = validateSettingsAgainstModelCapabilities(
    {
      durationSeconds: parsed.data.durationSeconds,
      aspectRatio: parsed.data.aspectRatio,
      resolution: parsed.data.resolution,
      hasImageReference: parsed.data.hasImageReference,
      hasVideoReference: parsed.data.hasVideoReference,
    },
    model,
  );

  if (!capCheck.valid) {
    return NextResponse.json(
      {
        error: {
          code: "CAPABILITY_MISMATCH",
          message: capCheck.errors.join(" "),
        },
      },
      { status: 422 },
    );
  }

  const sceneCount = Math.max(2, Math.ceil(parsed.data.durationSeconds / 8));
  const estimate = calculateRequiredCredits({
    sceneCount,
    durationSeconds: parsed.data.durationSeconds,
    videoCostPerSecondUsd: model.costPerSecondUsd ?? 0.35,
    imageCostPerSceneUsd: 0.05,
    audioCostUsd: parsed.data.voiceover ? Math.max(0.1, parsed.data.durationSeconds * 0.005) : 0,
    renderAndStorageCostUsd: 0.25,
    expectedRetryFactor: parsed.data.quality === "high" ? 1.25 : 1.15,
    costPerCreditUsd: 0.05,
    marginFactor: 1.5,
  });

  return NextResponse.json(
    {
      selectedModel: model,
      sceneCount,
      estimate,
      pricingNote: "Illustrative default provider rates; verify against live account pricing.",
    },
    { status: 200 },
  );
}
