import { parseSkillManifest, type SkillManifestJson } from "./manifest";
import { getExecutionProfile, validateDurationForFormat, type FormatExecutionProfile } from "./profiles";
import { assertAllowlistedTools } from "./tool-registry";

export interface ProductionPlanBatch {
  batchNumber: number;
  sceneNumbers: number[];
}

export interface CompiledProductionPlan {
  skillSlug: string;
  skillVersion: string;
  format: SkillManifestJson["format"];
  aspectRatio: SkillManifestJson["aspectRatio"];
  durationSeconds: number;
  estimatedSceneCount: number;
  estimatedPlatformCredits: number;
  profile: FormatExecutionProfile;
  batches: ProductionPlanBatch[];
  tools: string[];
  qualityChecks: string[];
}

export interface CompilePlanInput {
  manifest: unknown;
  durationSeconds: number;
  userHasPremium: boolean;
}

/**
 * Compiles a validated, version-pinned production plan from a declarative skill manifest.
 * Enforces access level, format duration bounds, allowlisted tools, and batched scene layout.
 */
export function compileProductionPlan(input: CompilePlanInput): CompiledProductionPlan {
  const manifest = parseSkillManifest(input.manifest);

  if (manifest.accessLevel === "premium" && !input.userHasPremium) {
    throw new Error("PREMIUM_SKILL_REQUIRED: Upgrade to Premium to execute this skill.");
  }

  const durationCheck = validateDurationForFormat(manifest.format, input.durationSeconds);
  if (!durationCheck.valid) {
    throw new Error(durationCheck.reason ?? "Invalid duration for skill format.");
  }

  assertAllowlistedTools(manifest.allowedTools);

  const profile = getExecutionProfile(manifest.format);
  const minutes = input.durationSeconds / 60;
  const estimatedSceneCount = Math.max(
    3,
    Math.round(minutes * manifest.costEstimateRules.estimatedScenesPerMinute),
  );
  const batchSize = Math.min(manifest.defaultBatchSize, profile.maxScenesPerBatch);
  const batches: ProductionPlanBatch[] = [];

  for (let start = 1; start <= estimatedSceneCount; start += batchSize) {
    const end = Math.min(estimatedSceneCount, start + batchSize - 1);
    const sceneNumbers: number[] = [];
    for (let n = start; n <= end; n++) sceneNumbers.push(n);
    batches.push({ batchNumber: batches.length + 1, sceneNumbers });
  }

  const estimatedPlatformCredits = Math.ceil(
    minutes * manifest.costEstimateRules.platformCreditsPerMinuteBase,
  );

  return {
    skillSlug: manifest.slug,
    skillVersion: manifest.version,
    format: manifest.format,
    aspectRatio: manifest.aspectRatio,
    durationSeconds: input.durationSeconds,
    estimatedSceneCount,
    estimatedPlatformCredits,
    profile,
    batches,
    tools: [...manifest.allowedTools],
    qualityChecks: [...manifest.qualityChecks],
  };
}
