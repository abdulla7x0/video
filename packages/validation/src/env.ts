import { z } from "zod";
import type { EnvReadinessReport } from "@ai-video-studio/shared-types";

const optionalNonEmptyString = z
  .string()
  .trim()
  .transform((val) => (val === "" ? undefined : val))
  .optional();

const optionalUrl = z
  .string()
  .trim()
  .transform((val) => (val === "" ? undefined : val))
  .pipe(z.string().url().optional())
  .optional();

/**
 * Browser-safe environment variables.
 * Only NEXT_PUBLIC_* variables may ever be exposed to client code.
 */
export const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optionalNonEmptyString,
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: optionalNonEmptyString,
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

/**
 * Full server-side environment schema.
 * In development/CI before all third-party integrations are provisioned, optional
 * integration keys are allowed to be blank; use `getEnvReadinessReport` to inspect
 * which integrations are configured, and `assertProductionEnv` to strictly enforce
 * required variables at production boot.
 */
export const serverEnvSchema = clientEnvSchema.extend({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // Supabase (server)
  SUPABASE_SECRET_KEY: optionalNonEmptyString,

  // AI providers
  GEMINI_API_KEY: optionalNonEmptyString,
  GEMINI_TEXT_MODEL: optionalNonEmptyString,
  FAL_KEY: optionalNonEmptyString,
  ELEVENLABS_API_KEY: optionalNonEmptyString,

  // Cloudflare R2
  R2_ACCOUNT_ID: optionalNonEmptyString,
  R2_ACCESS_KEY_ID: optionalNonEmptyString,
  R2_SECRET_ACCESS_KEY: optionalNonEmptyString,
  R2_BUCKET_NAME: optionalNonEmptyString,
  R2_ENDPOINT: optionalUrl,
  R2_PUBLIC_BASE_URL: optionalUrl,

  // Durable background jobs (Inngest)
  INNGEST_EVENT_KEY: optionalNonEmptyString,
  INNGEST_SIGNING_KEY: optionalNonEmptyString,

  // Payments (Stripe)
  STRIPE_SECRET_KEY: optionalNonEmptyString,
  STRIPE_WEBHOOK_SECRET: optionalNonEmptyString,

  // Application security
  APP_ENCRYPTION_KEY: optionalNonEmptyString,
  WEBHOOK_SECRET: optionalNonEmptyString,

  // Monitoring
  SENTRY_DSN: optionalUrl,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

const PRODUCTION_REQUIRED_KEYS: ReadonlyArray<keyof ServerEnv> = [
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "GEMINI_API_KEY",
  "FAL_KEY",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
  "R2_ENDPOINT",
  "INNGEST_EVENT_KEY",
  "INNGEST_SIGNING_KEY",
  "APP_ENCRYPTION_KEY",
  "WEBHOOK_SECRET",
];

function formatZodIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
}

export function validateClientEnv(
  source: Record<string, string | undefined>,
): ClientEnv {
  const result = clientEnvSchema.safeParse({
    NEXT_PUBLIC_APP_URL: source.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: source.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  });
  if (!result.success) {
    throw new Error(`Invalid client environment configuration: ${formatZodIssues(result.error)}`);
  }
  return result.data;
}

export function validateServerEnv(
  source: Record<string, string | undefined>,
): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid server environment configuration: ${formatZodIssues(result.error)}`);
  }
  return result.data;
}

export function getEnvReadinessReport(env: ServerEnv): EnvReadinessReport {
  const missingRequiredForProduction = PRODUCTION_REQUIRED_KEYS.filter(
    (key) => env[key] === undefined || env[key] === "",
  );

  return {
    nodeEnv: env.NODE_ENV,
    groups: {
      app: Boolean(env.NEXT_PUBLIC_APP_URL),
      supabase: Boolean(
        env.NEXT_PUBLIC_SUPABASE_URL &&
          env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY &&
          env.SUPABASE_SECRET_KEY,
      ),
      gemini: Boolean(env.GEMINI_API_KEY),
      fal: Boolean(env.FAL_KEY),
      audio: Boolean(env.ELEVENLABS_API_KEY),
      r2: Boolean(
        env.R2_ACCOUNT_ID &&
          env.R2_ACCESS_KEY_ID &&
          env.R2_SECRET_ACCESS_KEY &&
          env.R2_BUCKET_NAME &&
          env.R2_ENDPOINT,
      ),
      inngest: Boolean(env.INNGEST_EVENT_KEY && env.INNGEST_SIGNING_KEY),
      stripe: Boolean(
        env.STRIPE_SECRET_KEY &&
          env.STRIPE_WEBHOOK_SECRET &&
          env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
      ),
      security: Boolean(env.APP_ENCRYPTION_KEY && env.WEBHOOK_SECRET),
      sentry: Boolean(env.SENTRY_DSN),
    },
    missingRequiredForProduction,
  };
}

export function assertProductionEnv(env: ServerEnv): void {
  const report = getEnvReadinessReport(env);
  if (env.NODE_ENV === "production" && report.missingRequiredForProduction.length > 0) {
    throw new Error(
      `Missing required production environment variables: ${report.missingRequiredForProduction.join(", ")}`,
    );
  }
}
