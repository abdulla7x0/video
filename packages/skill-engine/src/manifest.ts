import { z } from "zod";

export const skillFormatSchema = z.enum(["short_form", "long_form"]);
export const skillAccessLevelSchema = z.enum(["free", "premium"]);
export const skillCapabilitySchema = z.enum(["llm", "image", "video", "tts", "music", "sfx"]);

export const skillManifestJsonSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case."),
  title: z.string().trim().min(3).max(120),
  category: z.string().trim().min(2).max(60),
  version: z
    .string()
    .trim()
    .regex(/^\d+\.\d+\.\d+$/, "Version must follow semver (e.g. 1.0.0)."),
  format: skillFormatSchema,
  aspectRatio: z.enum(["9:16", "16:9", "1:1"]),
  supportedDurationsSeconds: z.array(z.number().int().min(15).max(1200)).min(1),
  accessLevel: skillAccessLevelSchema,
  tagline: z.string().trim().min(10).max(200),
  description: z.string().trim().min(20).max(2000),
  requiredCapabilities: z.array(skillCapabilitySchema).min(1),
  recommendedProviders: z.array(z.string().trim().min(1)).min(1),
  defaultBatchSize: z.number().int().min(1).max(20).default(5),
  allowedTools: z.array(z.string().trim().min(1)).min(1),
  qualityChecks: z.array(z.string().trim().min(3)).min(1),
  costEstimateRules: z.object({
    estimatedScenesPerMinute: z.number().positive().max(30),
    platformCreditsPerMinuteBase: z.number().nonnegative(),
    requiresExternalMediaApi: z.boolean(),
    requiresExternalTtsApi: z.boolean(),
  }),
  executionMode: z.literal("declarative_allowlisted"),
});

export type SkillManifestJson = z.infer<typeof skillManifestJsonSchema>;

export function parseSkillManifest(input: unknown): SkillManifestJson {
  return skillManifestJsonSchema.parse(input);
}
