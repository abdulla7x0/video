import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  getEncryptionMasterKey,
  redactPotentialKey,
  validateSafeRemoteHttpsUrl,
  type PlatformConnectionProviderId,
  type VoxCpmConnectionPayload,
} from "@/lib/connections/catalog";
import { decryptSecret } from "@/lib/security/encryption";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

const testSchema = z.object({
  provider: z.enum(["fal", "elevenlabs", "google_tts", "voxcpm", "llm"]),
});

async function verifyProviderKey(
  provider: PlatformConnectionProviderId,
  rawSecret: string,
): Promise<{ ok: boolean; statusText: string }> {
  let tokenForRedaction = rawSecret;
  try {
    if (provider === "voxcpm") {
      const cfg = JSON.parse(rawSecret) as VoxCpmConnectionPayload;
      tokenForRedaction = cfg.apiKey ?? "";
      const urlCheck = validateSafeRemoteHttpsUrl(cfg.endpointUrl ?? "");
      if (!urlCheck.ok) return { ok: false, statusText: urlCheck.message };

      const probePath =
        cfg.apiFormat === "openai_compatible"
          ? "/v1/models"
          : cfg.apiFormat === "gradio_api"
            ? "/config"
            : "/health";
      const headers: Record<string, string> = {};
      if (cfg.apiKey?.trim()) {
        headers.Authorization = `Bearer ${cfg.apiKey.trim()}`;
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(`${urlCheck.normalizedUrl}${probePath}`, {
          method: "GET",
          headers,
          signal: controller.signal,
        });
        if (res.ok) {
          return { ok: true, statusText: `Connected to VoxCPM2 (${cfg.apiFormat}) endpoint.` };
        }
        return {
          ok: false,
          statusText: redactPotentialKey(
            `VoxCPM2 endpoint check returned HTTP ${res.status} at ${probePath}.`,
            tokenForRedaction,
          ),
        };
      } finally {
        clearTimeout(timer);
      }
    }

    const apiKey = rawSecret;
    if (provider === "elevenlabs") {
      const res = await fetch("https://api.elevenlabs.io/v1/user", {
        headers: { "xi-api-key": apiKey },
      });
      if (res.ok) return { ok: true, statusText: "Connected to ElevenLabs." };
      if (res.status === 401) return { ok: false, statusText: "Invalid ElevenLabs API key." };
      return { ok: false, statusText: `ElevenLabs returned HTTP ${res.status}.` };
    }

    if (provider === "google_tts") {
      const res = await fetch(
        `https://texttospeech.googleapis.com/v1/voices?key=${encodeURIComponent(apiKey)}`,
      );
      if (res.ok) return { ok: true, statusText: "Connected to Google Cloud TTS." };
      if (res.status === 400 || res.status === 401) return { ok: false, statusText: "Invalid Google Cloud TTS API key." };
      if (res.status === 403) return { ok: false, statusText: "Enable Cloud Text-to-Speech API and billing on this Google project." };
      return { ok: false, statusText: `Google TTS returned HTTP ${res.status}.` };
    }

    if (provider === "llm") {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      );
      if (res.ok) return { ok: true, statusText: "Connected to Google Gemini." };
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        return { ok: false, statusText: "Invalid Gemini API key or API access disabled." };
      }
      return { ok: false, statusText: `Gemini returned HTTP ${res.status}.` };
    }

    // fal.ai lightweight queue/auth check (no billable generation call!)
    const res = await fetch("https://rest.alpha.fal.ai/tokens/", {
      method: "POST",
      headers: { Authorization: `Key ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) return { ok: true, statusText: "Connected to fal.ai." };
    if (res.status === 401 || res.status === 403) {
      return { ok: false, statusText: "Invalid fal.ai API key or insufficient permissions." };
    }
    return { ok: false, statusText: `fal.ai returned HTTP ${res.status}.` };
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Network error reaching provider.";
    return { ok: false, statusText: redactPotentialKey(raw, tokenForRedaction) };
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`conn-test:${ip}`, { limit: 15, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many tests. Wait a minute and try again." } },
      { status: 429 },
    );
  }

  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const masterKey = getEncryptionMasterKey();
  if (!masterKey) {
    return NextResponse.json(
      { error: { code: "ENCRYPTION_NOT_CONFIGURED", message: "CREDENTIAL_ENCRYPTION_KEY is not configured." } },
      { status: 503 },
    );
  }

  const parsed = testSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid provider." } },
      { status: 400 },
    );
  }

  // Decrypt strictly in server memory via service_role client.
  const admin = createServiceRoleSupabaseClient();
  const { data: row } = await admin
    .from("user_provider_connections")
    .select("id, encrypted_credentials")
    .eq("user_id", auth.user.id)
    .eq("provider", parsed.data.provider)
    .maybeSingle();

  if (!row?.encrypted_credentials) {
    return NextResponse.json(
      { error: { code: "NOT_CONNECTED", message: "Save an API key for this provider first." } },
      { status: 404 },
    );
  }

  let decryptedKey = "";
  try {
    decryptedKey = decryptSecret(row.encrypted_credentials, masterKey);
  } catch {
    return NextResponse.json(
      { error: { code: "DECRYPT_FAILED", message: "Could not decrypt saved key. Please re-enter and save it." } },
      { status: 500 },
    );
  }

  const result = await verifyProviderKey(parsed.data.provider, decryptedKey);
  const safeMessage = redactPotentialKey(result.statusText, decryptedKey);

  await admin
    .from("user_provider_connections")
    .update({
      status: result.ok ? "connected" : "invalid",
      last_validated_at: new Date().toISOString(),
      last_error: result.ok ? null : safeMessage,
    })
    .eq("id", row.id);

  return NextResponse.json({
    ok: result.ok,
    status: result.ok ? "connected" : "invalid",
    message: safeMessage,
  });
}
