import { NextResponse } from "next/server";
import { DATABASE_TABLES } from "@ai-video-studio/database";
import { createPresignedDownloadUrl, isR2Configured } from "@/lib/storage/r2";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

interface ExportRow {
  id: string;
  project_id: string;
  user_id: string;
  storage_key: string;
  format: string;
  resolution: string | null;
  duration_seconds: number | null;
  created_at: string;
}

export async function GET() {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { data: exportsList, error } = await auth.supabase
    .from(DATABASE_TABLES.exports)
    .select("*")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false })
    .returns<ExportRow[]>();

  if (error) {
    return NextResponse.json(
      { error: { code: "EXPORTS_FETCH_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  const r2Ready = isR2Configured();
  const enriched = await Promise.all(
    (exportsList ?? []).map(async (exp) => ({
      ...exp,
      signed_download_url:
        r2Ready && exp.storage_key
          ? await createPresignedDownloadUrl({ storageKey: exp.storage_key, expiresInSeconds: 900 })
          : null,
    })),
  );

  return NextResponse.json({ exports: enriched, r2_configured: r2Ready }, { status: 200 });
}
