import { NextResponse, type NextRequest } from "next/server";
import { runReferenceAnalyzerAgent } from "@ai-video-studio/ai-orchestrator";
import { ProviderApiError, type InlineMediaPart } from "@ai-video-studio/ai-providers";
import { DATABASE_TABLES, type ReferenceAssetRow } from "@ai-video-studio/database";
import { uuidSchema } from "@ai-video-studio/validation";
import { resolveProviderCredential } from "@/lib/ai/api-keys";
import { createGeminiProvider } from "@/lib/ai/gemini";
import { isR2Configured, readStoredObjectBytes } from "@/lib/storage/r2";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(_request: NextRequest, { params }: RouteParams) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const geminiCred = await resolveProviderCredential("gemini", auth.user.id);
  if (!geminiCred) {
    return NextResponse.json(
      {
        error: {
          code: "GEMINI_NOT_CONFIGURED",
          message:
            "No Gemini API key configured. Add your free Google AI Studio key in Dashboard → API Keys or set GEMINI_API_KEY on the server.",
        },
      },
      { status: 503 },
    );
  }

  if (!isR2Configured()) {
    return NextResponse.json(
      {
        error: {
          code: "R2_NOT_CONFIGURED",
          message: "Cloudflare R2 must be configured to read reference media.",
        },
      },
      { status: 503 },
    );
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "Reference ID must be a valid UUID." } },
      { status: 400 },
    );
  }

  const { data: asset } = await auth.supabase
    .from(DATABASE_TABLES.referenceAssets)
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle<ReferenceAssetRow>();

  if (!asset) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Reference asset not found." } },
      { status: 404 },
    );
  }

  if (asset.processing_status !== "ready") {
    return NextResponse.json(
      {
        error: {
          code: "REFERENCE_NOT_READY",
          message: "Reference media must be verified and ready before analysis.",
        },
      },
      { status: 409 },
    );
  }

  const inlineMedia: InlineMediaPart[] = [];
  const mediaKeys: string[] = [];
  const mimeTypes: string[] = [];

  if (asset.mime_type?.startsWith("image/") && asset.storage_key) {
    const bytes = await readStoredObjectBytes(asset.storage_key);
    inlineMedia.push({
      mimeType: asset.mime_type,
      base64Data: Buffer.from(bytes).toString("base64"),
    });
    mediaKeys.push(asset.storage_key);
    mimeTypes.push(asset.mime_type);
  } else if (asset.frame_storage_keys && asset.frame_storage_keys.length > 0) {
    for (const frameKey of asset.frame_storage_keys.slice(0, 8)) {
      const bytes = await readStoredObjectBytes(frameKey);
      inlineMedia.push({
        mimeType: "image/jpeg",
        base64Data: Buffer.from(bytes).toString("base64"),
      });
      mediaKeys.push(frameKey);
      mimeTypes.push("image/jpeg");
    }
  } else {
    return NextResponse.json(
      {
        error: {
          code: "FRAMES_REQUIRED",
          message:
            "Video references require sampled JPEG frames extracted by the worker before style analysis.",
        },
      },
      { status: 409 },
    );
  }

  try {
    const provider = createGeminiProvider({
      apiKey: geminiCred.apiKey,
      defaultModel: geminiCred.defaultModel,
    });
    const analysis = await runReferenceAnalyzerAgent({
      provider,
      mediaKeys,
      mimeTypes,
      inlineMedia,
    });

    const { data: styleProfile, error } = await auth.supabase
      .from(DATABASE_TABLES.styleProfiles)
      .insert({
        project_id: asset.project_id,
        user_id: auth.user.id,
        analysis,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { error: { code: "STYLE_PROFILE_SAVE_FAILED", message: error.message } },
        { status: 500 },
      );
    }

    return NextResponse.json({ style_profile: styleProfile }, { status: 201 });
  } catch (err) {
    const status = err instanceof ProviderApiError && err.retryable ? 502 : 500;
    return NextResponse.json(
      {
        error: {
          code: "ANALYSIS_FAILED",
          message: err instanceof Error ? err.message : "Reference analysis failed.",
        },
      },
      { status },
    );
  }
}
