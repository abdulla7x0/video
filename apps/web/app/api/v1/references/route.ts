import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES, type ReferenceAssetRow } from "@ai-video-studio/database";
import { uuidSchema } from "@ai-video-studio/validation";
import { createPresignedDownloadUrl, isR2Configured } from "@/lib/storage/r2";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

export async function GET(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const projectId = request.nextUrl.searchParams.get("project_id");
  if (projectId && !uuidSchema.safeParse(projectId).success) {
    return NextResponse.json(
      { error: { code: "INVALID_PROJECT_ID", message: "project_id must be a valid UUID." } },
      { status: 400 },
    );
  }

  let query = auth.supabase
    .from(DATABASE_TABLES.referenceAssets)
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (projectId) {
    query = query.eq("project_id", projectId);
  }

  const { data: references, error } = await query.returns<ReferenceAssetRow[]>();

  if (error) {
    return NextResponse.json(
      { error: { code: "REFERENCES_FETCH_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  const r2Ready = isR2Configured();
  const enriched = await Promise.all(
    (references ?? []).map(async (ref) => {
      let signedDownloadUrl: string | null = null;
      let signedThumbnailUrl: string | null = null;
      if (r2Ready && ref.processing_status === "ready") {
        if (ref.storage_key) {
          signedDownloadUrl = await createPresignedDownloadUrl({ storageKey: ref.storage_key });
        }
        if (ref.thumbnail_storage_key) {
          signedThumbnailUrl = await createPresignedDownloadUrl({
            storageKey: ref.thumbnail_storage_key,
          });
        }
      }
      return {
        ...ref,
        signed_download_url: signedDownloadUrl,
        signed_thumbnail_url: signedThumbnailUrl,
      };
    }),
  );

  return NextResponse.json({ references: enriched, r2_configured: r2Ready }, { status: 200 });
}
