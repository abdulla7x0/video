import { z } from "zod";

export const skillSlugSchema = z
  .string()
  .trim()
  .min(3)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case.");

export const semverSchema = z
  .string()
  .trim()
  .regex(
    /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/,
    "Version must follow semantic versioning (e.g., 1.0.0).",
  );

export const supportedAgentIdSchema = z.enum(["antigravity", "claude-code", "generic"]);
export const skillOriginSchema = z.enum(["official", "community"]);
export const pricingModelSchema = z.enum(["free", "paid", "freemium"]);

export const skillDependencySchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z.enum(["runtime", "cli", "package", "mcp", "browser", "other"]),
  versionConstraint: z.string().trim().max(50).optional(),
  required: z.boolean(),
  purpose: z.string().trim().min(3).max(240),
  installHint: z.string().trim().max(240).optional(),
});

export const externalApiRequirementSchema = z.object({
  provider: z.string().trim().min(1).max(80),
  purpose: z.string().trim().min(3).max(240),
  required: z.boolean(),
  hasFreeTier: z.boolean(),
  requiresPaidAccount: z.boolean(),
  estimatedCostNote: z.string().trim().max(240).optional(),
  docsUrl: z.string().url().optional(),
});

export const skillQualityDisclosureSchema = z.object({
  whatItDoes: z.string().trim().min(10).max(500),
  outputTypes: z.array(z.string().trim().min(2).max(100)).min(1).max(10),
  supportedAgents: z.array(supportedAgentIdSchema).min(1),
  requiredTools: z.array(z.string().trim().min(1).max(100)).max(25),
  externalApisRequired: z.boolean(),
  hasPaidExternalApis: z.boolean(),
  howToInstallSummary: z.string().trim().min(10).max(500),
  howToUseSummary: z.string().trim().min(10).max(500),
  filesCreatedOrModified: z.array(z.string().trim().min(1).max(200)).max(40),
  knownLimitations: z.array(z.string().trim().min(3).max(240)).min(1).max(20),
});

export const skillManifestSchema = z
  .object({
    slug: skillSlugSchema,
    name: z.string().trim().min(3).max(100),
    version: semverSchema,
    shortDescription: z.string().trim().min(10).max(240),
    categorySlug: skillSlugSchema,
    tags: z.array(z.string().trim().min(2).max(40)).max(15),
    origin: skillOriginSchema,
    pricingModel: pricingModelSchema,
    license: z.string().trim().min(2).max(60),
    entryFile: z.literal("SKILL.md"),
    readmeFile: z.literal("README.md").optional(),
    dependencies: z.array(skillDependencySchema).max(30),
    externalApis: z.array(externalApiRequirementSchema).max(20),
    supportedAgents: z.array(supportedAgentIdSchema).min(1),
    disclosure: skillQualityDisclosureSchema,
    containsExecutableScripts: z.boolean(),
  })
  .superRefine((manifest, ctx) => {
    const anyPaidApi = manifest.externalApis.some((api) => api.requiresPaidAccount);
    if (anyPaidApi && !manifest.disclosure.hasPaidExternalApis) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["disclosure", "hasPaidExternalApis"],
        message:
          "Skills that list paid external APIs must set disclosure.hasPaidExternalApis to true.",
      });
    }
    const anyRequiredApi = manifest.externalApis.some((api) => api.required);
    if (anyRequiredApi && !manifest.disclosure.externalApisRequired) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["disclosure", "externalApisRequired"],
        message:
          "Skills with required external APIs must set disclosure.externalApisRequired to true.",
      });
    }
  });

export type ValidatedSkillManifest = z.infer<typeof skillManifestSchema>;
