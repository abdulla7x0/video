import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES, type ReferenceAssetRow } from "@ai-video-studio/database";
import { uuidSchema } from "@ai-video-studio/validation";
import { deleteStoredObject, isR2Configured } from "@/lib/storage/r2";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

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

  if (isR2Configured() && asset.storage_key) {
    await deleteStoredObject(asset.storage_key).catch(() => undefined);
  }

  const { error } = await auth.supabase
    .from(DATABASE_TABLES.referenceAssets)
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (error) {
    return NextResponse.json(
      { error: { code: "REFERENCE_DELETE_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({ deleted: true, id }, { status: 200 });
}
