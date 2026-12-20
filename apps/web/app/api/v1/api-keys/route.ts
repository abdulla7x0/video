import { NextResponse, type NextRequest } from "next/server";
import { API_KEY_PROVIDERS, type ApiKeyProviderId } from "@/lib/ai/api-key-catalog";
import {
  deleteApiKeySchema,
  getServerEnvKeyMap,
  isEncryptionConfigured,
  saveApiKeySchema,
  type UserApiKeyRow,
} from "@/lib/ai/api-keys";
import { getServerEnv } from "@/lib/env";
import { encryptSecret, maskApiKey } from "@/lib/security/encryption";
import { isSupabasePublicConfigured } from "@/lib/supabase/config";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

export const dynamic = "force-dynamic";

export interface ApiKeyStatusItem {
  provider: ApiKeyProviderId;
  hasUserKey: boolean;
  hasServerEnvKey: boolean;
  keyPreview: string | null;
  defaultModel: string | null;
  lastTestStatus: "connected" | "error" | null;
  lastTestMessage: string | null;
  lastTestedAt: string | null;
  updatedAt: string | null;
}

function buildEmptyStatuses(envMap: Record<ApiKeyProviderId, boolean>): ApiKeyStatusItem[] {
  return API_KEY_PROVIDERS.map((p) => ({
    provider: p.id,
    hasUserKey: false,
    hasServerEnvKey: envMap[p.id],
    keyPreview: null,
    defaultModel: p.recommendedModel ?? null,
    lastTestStatus: null,
    lastTestMessage: null,
    lastTestedAt: null,
    updatedAt: null,
  }));
}

export async function GET() {
  const envMap = getServerEnvKeyMap();
  const supabaseConfigured = isSupabasePublicConfigured();
  const encryptionConfigured = isEncryptionConfigured();

  // In local setup mode (before Supabase is provisioned), return safe boolean env status
  // so the user can still see what's configured and test keys live.
  if (!supabaseConfigured) {
    return NextResponse.json(
      {
        mode: "local_preview",
        supabaseConfigured: false,
        encryptionConfigured,
        authenticated: false,
        keys: buildEmptyStatuses(envMap),
      },
      { status: 200 },
    );
  }

  const auth = await requireApiUser();
  if (isAuthFailure(auth)) {
    return NextResponse.json(
      {
        mode: "signed_out",
        supabaseConfigured: true,
        encryptionConfigured,
        authenticated: false,
        keys: buildEmptyStatuses(envMap),
      },
      { status: 200 },
    );
  }

  const { data: rows, error } = await auth.supabase
    .from("user_api_keys")
    .select(
      "provider, key_preview, default_model, last_test_status, last_test_message, last_tested_at, updated_at",
    )
    .eq("user_id", auth.user.id);

  if (error) {
    return NextResponse.json(
      {
        mode: "migration_pending",
        supabaseConfigured: true,
        encryptionConfigured,
        authenticated: true,
        warning:
          "Apply supabase/migrations/202612200003_user_api_keys.sql in Supabase SQL Editor to enable saving keys to your account.",
        keys: buildEmptyStatuses(envMap),
      },
      { status: 200 },
    );
  }

  const byProvider = new Map<string, Partial<UserApiKeyRow>>();
  for (const row of (rows ?? []) as Partial<UserApiKeyRow>[]) {
    if (row.provider) byProvider.set(row.provider, row);
  }

  const keys: ApiKeyStatusItem[] = API_KEY_PROVIDERS.map((p) => {
    const saved = byProvider.get(p.id);
    return {
      provider: p.id,
      hasUserKey: Boolean(saved),
      hasServerEnvKey: envMap[p.id],
      keyPreview: saved?.key_preview ?? null,
      defaultModel: saved?.default_model ?? p.recommendedModel ?? null,
      lastTestStatus: saved?.last_test_status ?? null,
      lastTestMessage: saved?.last_test_message ?? null,
      lastTestedAt: saved?.last_tested_at ?? null,
      updatedAt: saved?.updated_at ?? null,
    };
  });

  return NextResponse.json(
    {
      mode: "database",
      supabaseConfigured: true,
      encryptionConfigured,
      authenticated: true,
      keys,
    },
    { status: 200 },
  );
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const env = getServerEnv();
  if (!env.APP_ENCRYPTION_KEY) {
    return NextResponse.json(
      {
        error: {
          code: "ENCRYPTION_KEY_MISSING",
          message:
            "APP_ENCRYPTION_KEY is not set on the server. Add a random 32+ character string to .env.local so user API keys are encrypted before saving.",
        },
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } },
      { status: 400 },
    );
  }

  const parsed = saveApiKeySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message ?? "Invalid API key payload.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const { provider, apiKey, defaultModel } = parsed.data;
  const encryptedKey = encryptSecret(apiKey, env.APP_ENCRYPTION_KEY);
  const keyPreview = maskApiKey(apiKey);

  const { data, error } = await auth.supabase
    .from("user_api_keys")
    .upsert(
      {
        user_id: auth.user.id,
        provider,
        encrypted_key: encryptedKey,
        key_preview: keyPreview,
        default_model: defaultModel ?? null,
        last_test_status: null,
        last_test_message: null,
        last_tested_at: null,
      },
      { onConflict: "user_id,provider" },
    )
    .select("provider, key_preview, default_model, updated_at")
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: {
          code: "SAVE_FAILED",
          message: error.message.includes("user_api_keys")
            ? "Database table user_api_keys not found. Run supabase/migrations/202612200003_user_api_keys.sql first."
            : error.message,
        },
      },
      { status: 500 },
    );
  }

  return NextResponse.json({ saved: true, key: data }, { status: 200 });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } },
      { status: 400 },
    );
  }

  const parsed = deleteApiKeySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid provider." } },
      { status: 400 },
    );
  }

  const { error } = await auth.supabase
    .from("user_api_keys")
    .delete()
    .eq("user_id", auth.user.id)
    .eq("provider", parsed.data.provider);

  if (error) {
    return NextResponse.json(
      { error: { code: "DELETE_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({ deleted: true, provider: parsed.data.provider }, { status: 200 });
}
