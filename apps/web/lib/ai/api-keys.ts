import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { decryptSecret } from "@/lib/security/encryption";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { isSupabasePublicConfigured } from "@/lib/supabase/config";
import type { ApiKeyProviderId } from "./api-key-catalog";

export const apiKeyProviderSchema = z.enum(["gemini", "elevenlabs", "fal"]);

export const saveApiKeySchema = z.object({
  provider: apiKeyProviderSchema,
  apiKey: z.string().trim().min(8, "API key looks too short.").max(512, "API key is too long."),
  defaultModel: z.string().trim().min(1).max(120).optional(),
});

export const testApiKeySchema = z.object({
  provider: apiKeyProviderSchema,
  apiKey: z.string().trim().min(1).max(512).optional(),
  defaultModel: z.string().trim().min(1).max(120).optional(),
});

export const deleteApiKeySchema = z.object({
  provider: apiKeyProviderSchema,
});

export interface UserApiKeyRow {
  id: string;
  user_id: string;
  provider: ApiKeyProviderId;
  encrypted_key: string;
  key_preview: string;
  default_model: string | null;
  last_test_status: "connected" | "error" | null;
  last_test_message: string | null;
  last_tested_at: string | null;
  updated_at: string;
}

export interface ResolvedProviderCredential {
  apiKey: string;
  source: "user" | "env";
  defaultModel?: string;
}

export interface ConnectionTestResult {
  ok: boolean;
  provider: ApiKeyProviderId;
  message: string;
  statusCode?: number;
  details?: Record<string, unknown>;
}

export function getServerEnvKeyForProvider(provider: ApiKeyProviderId): string | undefined {
  const env = getServerEnv();
  if (provider === "gemini") return env.GEMINI_API_KEY;
  if (provider === "elevenlabs") return env.ELEVENLABS_API_KEY;
  if (provider === "fal") return env.FAL_KEY;
  return undefined;
}

export function getServerEnvKeyMap(): Record<ApiKeyProviderId, boolean> {
  const env = getServerEnv();
  return {
    gemini: Boolean(env.GEMINI_API_KEY),
    elevenlabs: Boolean(env.ELEVENLABS_API_KEY),
    fal: Boolean(env.FAL_KEY),
  };
}

export function isEncryptionConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.APP_ENCRYPTION_KEY);
}

/**
 * Resolves the active API key for a provider:
 * 1. Checks the user's encrypted DB key (when Supabase + APP_ENCRYPTION_KEY + userId are available)
 * 2. Falls back to the server environment variable (.env.local / secret manager)
 */
export async function resolveProviderCredential(
  provider: ApiKeyProviderId,
  userId?: string | null,
): Promise<ResolvedProviderCredential | null> {
  const env = getServerEnv();

  if (userId && isSupabasePublicConfigured() && env.SUPABASE_SECRET_KEY && env.APP_ENCRYPTION_KEY) {
    try {
      const admin = createServiceRoleSupabaseClient();
      const { data } = await admin
        .from("user_api_keys")
        .select("encrypted_key, default_model")
        .eq("user_id", userId)
        .eq("provider", provider)
        .maybeSingle<Pick<UserApiKeyRow, "encrypted_key" | "default_model">>();

      if (data?.encrypted_key) {
        const decrypted = decryptSecret(data.encrypted_key, env.APP_ENCRYPTION_KEY);
        return {
          apiKey: decrypted,
          source: "user",
          defaultModel:
            data.default_model ?? (provider === "gemini" ? env.GEMINI_TEXT_MODEL : undefined),
        };
      }
    } catch {
      // Fall through to server env if table is not migrated yet or decryption fails.
    }
  }

  const envKey = getServerEnvKeyForProvider(provider);
  if (envKey) {
    return {
      apiKey: envKey,
      source: "env",
      defaultModel: provider === "gemini" ? env.GEMINI_TEXT_MODEL : undefined,
    };
  }

  return null;
}

/**
 * Runs a lightweight, zero-credit live connectivity check against the provider API.
 */
export async function testProviderConnection(
  provider: ApiKeyProviderId,
  apiKey: string,
  defaultModel?: string,
): Promise<ConnectionTestResult> {
  const key = apiKey.trim();
  if (!key) {
    return { ok: false, provider, message: "Please paste an API key first." };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    if (provider === "gemini") {
      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models?pageSize=20",
        {
          method: "GET",
          headers: { "x-goog-api-key": key },
          signal: controller.signal,
        },
      );
      const data = (await response.json().catch(() => ({}))) as {
        models?: Array<{ name?: string }>;
        error?: { message?: string };
      };

      if (!response.ok) {
        return {
          ok: false,
          provider,
          statusCode: response.status,
          message:
            data.error?.message ||
            `Gemini rejected the key (HTTP ${response.status}). Check that you copied the full key from Google AI Studio.`,
        };
      }

      const modelNames = (data.models ?? [])
        .map((m) => m.name?.replace(/^models\//, "") ?? "")
        .filter(Boolean);
      const requested = defaultModel?.trim() || "gemini-2.5-flash";
      const hasRequested =
        modelNames.length === 0 || modelNames.some((n) => n === requested || n.startsWith(requested));

      return {
        ok: true,
        provider,
        statusCode: response.status,
        message: hasRequested
          ? `Connected! Gemini key is valid and ready (${requested}).`
          : `Connected! Gemini key is valid (${modelNames.length} models returned).`,
        details: { modelsFound: modelNames.length, model: requested },
      };
    }

    if (provider === "elevenlabs") {
      const response = await fetch("https://api.elevenlabs.io/v1/voices", {
        method: "GET",
        headers: { "xi-api-key": key },
        signal: controller.signal,
      });
      const data = (await response.json().catch(() => ({}))) as {
        voices?: Array<{ voice_id?: string }>;
        detail?: { message?: string } | string;
      };

      if (!response.ok) {
        const detailMsg =
          typeof data.detail === "string" ? data.detail : data.detail?.message;
        return {
          ok: false,
          provider,
          statusCode: response.status,
          message:
            detailMsg ||
            `ElevenLabs rejected the key (HTTP ${response.status}). Check Settings → API Keys in ElevenLabs.`,
        };
      }

      const voiceCount = data.voices?.length ?? 0;
      return {
        ok: true,
        provider,
        statusCode: response.status,
        message: `Connected! Found ${voiceCount} available voice${voiceCount === 1 ? "" : "s"} (0 credits used).`,
        details: { voiceCount },
      };
    }

    if (provider === "fal") {
      // Lightweight queue status lookup with a nil UUID — returns 401/403 for invalid keys,
      // and 404/400/422 when the Authorization header is accepted, with zero generation cost.
      const response = await fetch(
        "https://queue.fal.run/fal-ai/fast-sdxl/requests/00000000-0000-0000-0000-000000000000/status",
        {
          method: "GET",
          headers: { Authorization: `Key ${key}` },
          signal: controller.signal,
        },
      );

      if (response.status === 401 || response.status === 403) {
        return {
          ok: false,
          provider,
          statusCode: response.status,
          message:
            "fal.ai rejected the key (401 Unauthorized). Make sure you copied the full key (key_id:key_secret) with no extra spaces.",
        };
      }

      if (response.status === 404 || response.status === 400 || response.status === 422 || response.ok) {
        return {
          ok: true,
          provider,
          statusCode: response.status,
          message:
            "Connected! fal.ai accepted your API key (0 credits used). Ensure your fal.ai balance is funded before generating video clips.",
        };
      }

      return {
        ok: false,
        provider,
        statusCode: response.status,
        message: `Unexpected response from fal.ai (HTTP ${response.status}).`,
      };
    }

    return { ok: false, provider, message: "Unsupported provider." };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      provider,
      message: isAbort
        ? `Connection test to ${provider} timed out after 12s.`
        : `Could not reach ${provider}: ${err instanceof Error ? err.message : String(err)}`,
    };
  } finally {
    clearTimeout(timeout);
  }
}
