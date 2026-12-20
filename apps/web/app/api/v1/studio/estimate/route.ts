import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getLaunchSkillBySlug } from "@/lib/skills/launch-catalog";

const estimateSchema = z.object({
  skillSlug: z.string().trim().min(2),
  durationSeconds: z.number().int().min(15).max(1200),
  ttsProvider: z
    .enum(["elevenlabs", "google_tts", "voxcpm_hosted", "voxcpm_own"])
    .default("elevenlabs"),
  resolution: z.enum(["720p", "1080p"]).default("1080p"),
});

/**
 * Computes SEPARATE estimates for:
 *   Flow A: Platform Credits (rendering, worker time, R2 storage, + GPU time if using platform-hosted VoxCPM2)
 *   Flow B: External AI Provider Usage (paid directly by user to fal.ai / commercial TTS / own GPU host)
 * Note: Clearly labeled as preliminary estimates until real infrastructure is benchmarked.
 */
export async function POST(request: NextRequest) {
  const parsed = estimateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid estimate parameters." } },
      { status: 400 },
    );
  }

  const skill = getLaunchSkillBySlug(parsed.data.skillSlug);
  if (!skill) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Skill not found." } },
      { status: 404 },
    );
  }

  const minutes = parsed.data.durationSeconds / 60;
  const scenesPerMinute = skill.format === "short_form" ? 10 : 5;
  const sceneCount = Math.max(3, Math.round(minutes * scenesPerMinute));
  const batchSize = skill.format === "short_form" ? 12 : 6;
  const batches = Math.ceil(sceneCount / batchSize);

  const resMultiplier = parsed.data.resolution === "1080p" ? 1.3 : 1.0;
  const baseRenderCredits = Math.max(
    1,
    Math.ceil(minutes * (skill.format === "short_form" ? 5 : 4) * resMultiplier),
  );

  const estimatedChars = Math.round(minutes * 900); // ~150 wpm * ~6 chars
  const isVoxHosted = parsed.data.ttsProvider === "voxcpm_hosted";
  const isVoxOwn = parsed.data.ttsProvider === "voxcpm_own";

  // Preliminary GPU estimate for platform-hosted VoxCPM2 (~0.35 RTF, 0.1 credits/GPU-sec — benchmark before launch!)
  const estimatedGpuSeconds = isVoxHosted
    ? Number((parsed.data.durationSeconds * 0.35).toFixed(1))
    : 0;
  const voxHostedCredits = isVoxHosted ? Math.max(1, Math.ceil(estimatedGpuSeconds * 0.1)) : 0;
  const estimatedPlatformCredits = baseRenderCredits + voxHostedCredits;

  const ttsRatePer1k =
    parsed.data.ttsProvider === "elevenlabs"
      ? 0.18
      : parsed.data.ttsProvider === "google_tts"
        ? 0.016
        : 0;
  const estimatedTtsUsd = Number(((estimatedChars / 1000) * ttsRatePer1k).toFixed(3));
  const estimatedVisualUsd = Number((sceneCount * 0.08).toFixed(2));
  const audioSampleRateHz = isVoxHosted || isVoxOwn ? 48_000 : 44_100;

  return NextResponse.json({
    preliminary: true,
    skillSlug: skill.slug,
    format: skill.format,
    aspectRatio: skill.aspectRatio,
    durationSeconds: parsed.data.durationSeconds,
    sceneCount,
    batches,
    audioSampleRateHz,
    platformCredits: {
      estimated: estimatedPlatformCredits,
      renderCredits: baseRenderCredits,
      voxCpmGpuCredits: voxHostedCredits,
      estimatedGpuSeconds,
      note: isVoxHosted
        ? "Includes preliminary GPU worker credits for platform-hosted VoxCPM2 (48 kHz) plus FFmpeg render & R2 storage. Not unlimited-free; benchmark required."
        : "Preliminary estimate for FFmpeg worker time, orchestration, and R2 storage.",
    },
    externalProviderCosts: {
      estimatedTotalUsd: Number((estimatedVisualUsd + estimatedTtsUsd).toFixed(2)),
      visualsUsd: estimatedVisualUsd,
      ttsUsd: estimatedTtsUsd,
      ttsProvider: parsed.data.ttsProvider,
      note: isVoxOwn
        ? "You pay your own VoxCPM2 GPU host directly for narration ($0 external TTS fee charged by platform). Visuals bill your fal.ai account."
        : isVoxHosted
          ? "Visuals bill your fal.ai account. VoxCPM2 narration runs on platform GPU credits (shown above)."
          : "Billed directly to your own connected AI provider accounts — NOT deducted from platform credits.",
    },
  });
}
