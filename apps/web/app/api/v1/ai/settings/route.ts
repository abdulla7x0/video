import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { encryptSecret, maskApiKey } from "@/lib/security/encryption";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

const syncSchema = z.object({
  provider: z.enum(["anthropic", "openai", "gemini", "openrouter", "custom"]),
  model: z.string().trim().max(160),
  customBaseUrl: z.string().trim().max(300).optional(),
  syncEnabled: z.boolean(),
  apiKey: z.string().max(400).optional(),
});

export async function GET() {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { data } = await auth.supabase
    .from("user_ai_settings")
    .select("provider, model, custom_base_url, sync_enabled, key_preview, updated_at")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  return NextResponse.json({ settings: data ?? null });
}

export async function PUT(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const parsed = syncSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid AI settings payload." } },
      { status: 400 },
    );
  }

  let encryptedKey: string | null = null;
  let keyPreview: string | null = null;

  if (parsed.data.syncEnabled && parsed.data.apiKey?.trim()) {
    const serverKey = process.env.APP_ENCRYPTION_KEY?.trim();
    if (!serverKey) {
      return NextResponse.json(
        {
          error: {
            code: "SYNC_UNAVAILABLE",
            message: "Server encryption key is not configured. Keep browser-only storage enabled.",
          },
        },
        { status: 503 },
      );
    }
    encryptedKey = encryptSecret(parsed.data.apiKey.trim(), serverKey);
    keyPreview = maskApiKey(parsed.data.apiKey.trim());
  }

  const updatePayload: Record<string, unknown> = {
    user_id: auth.user.id,
    provider: parsed.data.provider,
    model: parsed.data.model,
    custom_base_url: parsed.data.customBaseUrl ?? null,
    sync_enabled: parsed.data.syncEnabled,
  };
  if (!parsed.data.syncEnabled) {
    updatePayload.encrypted_api_key = null;
    updatePayload.key_preview = null;
  } else if (encryptedKey) {
    updatePayload.encrypted_api_key = encryptedKey;
    updatePayload.key_preview = keyPreview;
  }

  const { data, error } = await auth.supabase
    .from("user_ai_settings")
    .upsert(updatePayload, { onConflict: "user_id" })
    .select("provider, model, custom_base_url, sync_enabled, key_preview, updated_at")
    .single();

  if (error) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Failed to save AI sync settings." } },
      { status: 500 },
    );
  }

  return NextResponse.json({ settings: data });
}

export async function DELETE() {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  await auth.supabase.from("user_ai_settings").delete().eq("user_id", auth.user.id);
  return NextResponse.json({ ok: true });
}
