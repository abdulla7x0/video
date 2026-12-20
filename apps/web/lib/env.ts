import {
  getEnvReadinessReport,
  validateClientEnv,
  validateServerEnv,
  type ClientEnv,
  type ServerEnv,
} from "@ai-video-studio/validation";
import type { EnvReadinessReport } from "@ai-video-studio/shared-types";

let cachedServerEnv: ServerEnv | null = null;
let cachedClientEnv: ClientEnv | null = null;

/**
 * Validated browser-safe environment variables.
 */
export function getClientEnv(): ClientEnv {
  if (!cachedClientEnv) {
    cachedClientEnv = validateClientEnv({
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    });
  }
  return cachedClientEnv;
}

/**
 * Validated server-only environment variables.
 * Never import this function into a Client Component.
 */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must only be called on the server.");
  }
  if (!cachedServerEnv) {
    cachedServerEnv = validateServerEnv(process.env);
  }
  return cachedServerEnv;
}

export function getServerEnvReadiness(): EnvReadinessReport {
  return getEnvReadinessReport(getServerEnv());
}
