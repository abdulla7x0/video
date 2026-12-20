import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES, type ReferenceAssetRow } from "@ai-video-studio/database";
import {
  ALLOWED_REFERENCE_MIME_TYPES,
  inspectFileMagicBytes,
  uuidSchema,
  type AllowedReferenceMimeType,
} from "@ai-video-studio/validation";
import {
  deleteStoredObject,
  headStoredObject,
  isR2Configured,
  readStoredObjectPrefix,
} from "@/lib/storage/r2";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(_request: NextRequest, { params }: RouteParams) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  if (!isR2Configured()) {
    return NextResponse.json(
      { error: { code: "R2_NOT_CONFIGURED", message: "Cloudflare R2 is not configured." } },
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

  if (!asset || asset.source_type !== "upload" || !asset.storage_key || !asset.mime_type) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Upload reference not found." } },
      { status: 404 },
    );
  }

  const mimeRule = ALLOWED_REFERENCE_MIME_TYPES[asset.mime_type as AllowedReferenceMimeType];
  if (!mimeRule) {
    return NextResponse.json(
      { error: { code: "UNSUPPORTED_MIME", message: "Unsupported reference MIME type." } },
      { status: 400 },
    );
  }

  let head: { contentLength: number; contentType: string | undefined };
  try {
    head = await headStoredObject(asset.storage_key);
  } catch {
    return NextResponse.json(
      { error: { code: "UPLOAD_MISSING", message: "Uploaded object not found in storage." } },
      { status: 400 },
    );
  }

  if (head.contentLength <= 0 || head.contentLength > mimeRule.maxBytes) {
    await deleteStoredObject(asset.storage_key).catch(() => undefined);
    await auth.supabase
      .from(DATABASE_TABLES.referenceAssets)
      .update({
        processing_status: "rejected",
        metadata: { ...asset.metadata, rejection_reason: "actual_file_size_out_of_bounds" },
      })
      .eq("id", asset.id)
      .eq("user_id", auth.user.id);

    return NextResponse.json(
      { error: { code: "FILE_SIZE_INVALID", message: "Uploaded file size is invalid." } },
      { status: 400 },
    );
  }

  const prefixBytes = await readStoredObjectPrefix(asset.storage_key, 64);
  const validSignature = inspectFileMagicBytes(
    prefixBytes,
    asset.mime_type as AllowedReferenceMimeType,
  );

  if (!validSignature) {
    await deleteStoredObject(asset.storage_key).catch(() => undefined);
    await auth.supabase
      .from(DATABASE_TABLES.referenceAssets)
      .update({
        processing_status: "rejected",
        metadata: { ...asset.metadata, rejection_reason: "magic_byte_signature_mismatch" },
      })
      .eq("id", asset.id)
      .eq("user_id", auth.user.id);

    return NextResponse.json(
      {
        error: {
          code: "INVALID_FILE_SIGNATURE",
          message: "File content does not match its declared MIME type. Upload rejected.",
        },
      },
      { status: 400 },
    );
  }

  const { data: updated, error } = await auth.supabase
    .from(DATABASE_TABLES.referenceAssets)
    .update({
      file_size: head.contentLength,
      processing_status: "ready",
      metadata: {
        ...asset.metadata,
        verified_content_length: head.contentLength,
        verified_magic_bytes: true,
        verified_at: new Date().toISOString(),
      },
    })
    .eq("id", asset.id)
    .eq("user_id", auth.user.id)
    .select("*")
    .single<ReferenceAssetRow>();

  if (error) {
    return NextResponse.json(
      { error: { code: "REFERENCE_UPDATE_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({ reference: updated }, { status: 200 });
}
