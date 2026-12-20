import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES, type ReferenceAssetRow } from "@ai-video-studio/database";
import {
  buildReferenceStorageKey,
  referenceUploadRequestSchema,
} from "@ai-video-studio/validation";
import { createPresignedUploadUrl, isR2Configured } from "@/lib/storage/r2";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const limit = checkRateLimit(`ref-upload:${auth.user.id}`, { limit: 20, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Upload rate limit exceeded." } },
      { status: 429 },
    );
  }

  if (!isR2Configured()) {
    return NextResponse.json(
      {
        error: {
          code: "R2_NOT_CONFIGURED",
          message:
            "Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_ENDPOINT.",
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

  const parsed = referenceUploadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid upload authorization request.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  // Verify user owns the target project
  const { data: project } = await auth.supabase
    .from(DATABASE_TABLES.projects)
    .select("id")
    .eq("id", parsed.data.project_id)
    .eq("user_id", auth.user.id)
    .maybeSingle<{ id: string }>();

  if (!project) {
    return NextResponse.json(
      { error: { code: "PROJECT_NOT_FOUND", message: "Target project not found." } },
      { status: 404 },
    );
  }

  const assetId = crypto.randomUUID();
  const storageKey = buildReferenceStorageKey({
    userId: auth.user.id,
    projectId: parsed.data.project_id,
    assetId,
    filename: parsed.data.filename,
  });

  const { data: reference, error } = await auth.supabase
    .from(DATABASE_TABLES.referenceAssets)
    .insert({
      id: assetId,
      project_id: parsed.data.project_id,
      user_id: auth.user.id,
      source_type: "upload",
      storage_key: storageKey,
      mime_type: parsed.data.mime_type,
      file_size: parsed.data.file_size,
      processing_status: "pending",
      rights_confirmed: true,
      rights_confirmed_at: new Date().toISOString(),
      metadata: { original_filename: parsed.data.filename },
    })
    .select("*")
    .single<ReferenceAssetRow>();

  if (error) {
    return NextResponse.json(
      { error: { code: "REFERENCE_CREATE_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  const uploadUrl = await createPresignedUploadUrl({
    storageKey,
    contentType: parsed.data.mime_type,
    contentLength: parsed.data.file_size,
    expiresInSeconds: 600,
  });

  return NextResponse.json(
    {
      reference,
      upload_url: uploadUrl,
      storage_key: storageKey,
      expires_in_seconds: 600,
    },
    { status: 201 },
  );
}
