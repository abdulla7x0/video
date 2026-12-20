import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES } from "@ai-video-studio/database";
import { uuidSchema } from "@ai-video-studio/validation";
import { createPresignedDownloadUrl, isR2Configured } from "@/lib/storage/r2";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "Export ID must be a valid UUID." } },
      { status: 400 },
    );
  }

  const { data: exp } = await auth.supabase
    .from(DATABASE_TABLES.exports)
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle<{
      id: string;
      project_id: string;
      user_id: string;
      storage_key: string;
      format: string;
      resolution: string | null;
      duration_seconds: number | null;
      created_at: string;
    }>();

  if (!exp) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Export not found." } },
      { status: 404 },
    );
  }

  const signedDownloadUrl =
    isR2Configured() && exp.storage_key
      ? await createPresignedDownloadUrl({ storageKey: exp.storage_key, expiresInSeconds: 900 })
      : null;

  return NextResponse.json(
    {
      export: {
        ...exp,
        signed_download_url: signedDownloadUrl,
      },
    },
    { status: 200 },
  );
}
