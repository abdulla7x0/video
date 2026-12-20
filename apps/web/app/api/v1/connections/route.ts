import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  getEncryptionMasterKey,
  maskVoxCpmPreview,
  PLATFORM_CONNECTION_GUIDES,
  validateSafeRemoteHttpsUrl,
} from "@/lib/connections/catalog";
import { encryptSecret, maskApiKey } from "@/lib/security/encryption";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

const saveSchema = z.discriminatedUnion("provider", [
  z.object({
    provider: z.enum(["fal", "elevenlabs", "google_tts", "llm"]),
    apiKey: z.string().trim().min(8, "API key looks too short.").max(400),
  }),
  z.object({
    provider: z.literal("voxcpm"),
    endpointUrl: z.string().trim().min(8, "Endpoint URL is required.").max(300),
    apiKey: z.string().trim().max(400).optional().default(""),
    apiFormat: z
      .enum(["standard_json", "openai_compatible", "gradio_api"])
      .default("standard_json"),
    modelVersion: z.string().trim().min(2).max(120).default("openbmb/VoxCPM2"),
  }),
]);

const deleteSchema = z.object({
  provider: z.enum(["fal", "elevenlabs", "google_tts", "voxcpm", "llm"]),
});

export async function GET() {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  // Read strictly masked safe metadata — NEVER select encrypted_credentials in client APIs.
  const { data, error } = await auth.supabase
    .from("user_provider_connections_safe")
    .select("id, provider, key_preview, status, last_validated_at, last_error, updated_at")
    .eq("user_id", auth.user.id);

  if (error) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not load your AI connections. Ensure Phase 3 migration is applied." } },
      { status: 500 },
    );
  }

  return NextResponse.json({
    connections: data ?? [],
    providers: PLATFORM_CONNECTION_GUIDES.map((g) => ({ id: g.id, name: g.name })),
  });
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`conn-save:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many updates. Please wait a minute." } },
      { status: 429 },
    );
  }

  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const masterKey = getEncryptionMasterKey();
  if (!masterKey) {
    return NextResponse.json(
      {
        error: {
          code: "ENCRYPTION_NOT_CONFIGURED",
          message:
            "Server encryption key is missing. Set CREDENTIAL_ENCRYPTION_KEY in .env.local before saving API keys.",
        },
      },
      { status: 503 },
    );
  }

  const parsed = saveSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid API key." } },
      { status: 400 },
    );
  }

  let secretToEncrypt = "";
  let preview = "";
  let capabilities: Record<string, unknown> = {};

  if (parsed.data.provider === "voxcpm") {
    const urlCheck = validateSafeRemoteHttpsUrl(parsed.data.endpointUrl);
    if (!urlCheck.ok) {
      return NextResponse.json(
        { error: { code: "INVALID_ENDPOINT", message: urlCheck.message } },
        { status: 400 },
      );
    }
    secretToEncrypt = JSON.stringify({
      endpointUrl: urlCheck.normalizedUrl,
      apiKey: parsed.data.apiKey ?? "",
      apiFormat: parsed.data.apiFormat,
      modelVersion: parsed.data.modelVersion,
    });
    preview = maskVoxCpmPreview(urlCheck.origin, parsed.data.apiKey);
    capabilities = {
      deploymentMode: "user_owned",
      apiFormat: parsed.data.apiFormat,
      modelVersion: parsed.data.modelVersion,
      supportsVoiceDesign: parsed.data.apiFormat !== "openai_compatible",
      supportsVoiceCloning: parsed.data.apiFormat !== "openai_compatible",
      maxSampleRateHz: parsed.data.apiFormat === "openai_compatible" ? 24000 : 48000,
    };
  } else {
    secretToEncrypt = parsed.data.apiKey;
    preview = maskApiKey(parsed.data.apiKey);
  }

  const encrypted = encryptSecret(secretToEncrypt, masterKey);

  const { error } = await auth.supabase
    .from("user_provider_connections")
    .upsert(
      {
        user_id: auth.user.id,
        provider: parsed.data.provider,
        encrypted_credentials: encrypted,
        key_preview: preview,
        capabilities,
        status: "unverified",
        last_error: null,
      },
      { onConflict: "user_id,provider" },
    );

  if (error) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not save encrypted connection." } },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    connection: {
      provider: parsed.data.provider,
      key_preview: preview,
      capabilities,
      status: "unverified",
    },
  });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const parsed = deleteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid provider." } },
      { status: 400 },
    );
  }

  await auth.supabase
    .from("user_provider_connections")
    .delete()
    .eq("user_id", auth.user.id)
    .eq("provider", parsed.data.provider);

  return NextResponse.json({ ok: true });
}
