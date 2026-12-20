import { z } from "zod";
import { outputSettingsSchema, studioSlugSchema } from "./generation";

export const uuidSchema = z.string().uuid();

export const updateProfileSchema = z
  .object({
    full_name: z.string().trim().min(1).max(120).optional(),
    username: z
      .string()
      .trim()
      .min(3)
      .max(40)
      .regex(/^[a-zA-Z0-9_]+$/, "Username may only contain letters, numbers, and underscores.")
      .optional(),
  })
  .strict();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const createProjectSchema = z
  .object({
    studio_slug: studioSlugSchema,
    title: z.string().trim().min(3).max(120),
    prompt: z.string().trim().min(5).max(4000),
    settings: outputSettingsSchema.partial().optional().default({}),
  })
  .strict();

export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    prompt: z.string().trim().min(5).max(4000).optional(),
    studio_slug: studioSlugSchema.optional(),
    settings: outputSettingsSchema.partial().optional(),
  })
  .strict();

export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

/**
 * Prevents open redirects in auth callbacks and login flows.
 * Only permits single-leading-slash relative application paths.
 */
export function sanitizeRedirectPath(raw: string | null | undefined, fallback = "/dashboard"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}
