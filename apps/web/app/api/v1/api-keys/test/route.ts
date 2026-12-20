import { NextResponse, type NextRequest } from "next/server";
import {
  resolveProviderCredential,
  testApiKeySchema,
  testProviderConnection,
} from "@/lib/ai/api-keys";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { isSupabasePublicConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`api-key-test:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMITED",
          message: "Too many connection test attempts. Please wait a minute and retry.",
        },
      },
      { status: 429 },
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

  const parsed = testApiKeySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid test request.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const { provider, apiKey, defaultModel } = parsed.data;
  let userId: string | null = null;
  let supabase: Awaited<ReturnType<typeof createServerSupabaseClient>> | null = null;

  if (isSupabasePublicConfigured()) {
    supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  // Prefer the freshly pasted key if supplied; otherwise test saved user key or server env key.
  let keyToTest = apiKey?.trim();
  let modelToTest = defaultModel?.trim();
  let source: "input" | "user" | "env" = "input";

  if (!keyToTest) {
    const resolved = await resolveProviderCredential(provider, userId);
    if (!resolved) {
      return NextResponse.json(
        {
          ok: false,
          provider,
          message: `No API key found for ${provider}. Paste your key in the box and try again.`,
        },
        { status: 400 },
      );
    }
    keyToTest = resolved.apiKey;
    modelToTest = modelToTest ?? resolved.defaultModel;
    source = resolved.source;
  }

  const result = await testProviderConnection(provider, keyToTest, modelToTest);

  // Record test status on the saved DB row when testing a saved user key.
  if (supabase && userId && source === "user") {
    await supabase
      .from("user_api_keys")
      .update({
        last_test_status: result.ok ? "connected" : "error",
        last_test_message: result.message.slice(0, 500),
        last_tested_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("provider", provider);
  }

  return NextResponse.json({ ...result, source }, { status: 200 });
}
