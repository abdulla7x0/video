import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES, type ProfileRow } from "@ai-video-studio/database";
import { updateProfileSchema } from "@ai-video-studio/validation";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

export async function GET() {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { data: profile, error } = await auth.supabase
    .from(DATABASE_TABLES.profiles)
    .select("*")
    .eq("id", auth.user.id)
    .maybeSingle<ProfileRow>();

  if (error) {
    return NextResponse.json(
      { error: { code: "PROFILE_FETCH_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({ profile, email: auth.user.email }, { status: 200 });
}

export async function PATCH(request: NextRequest) {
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

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid profile fields.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const { data: profile, error } = await auth.supabase
    .from(DATABASE_TABLES.profiles)
    .update(parsed.data)
    .eq("id", auth.user.id)
    .select("*")
    .single<ProfileRow>();

  if (error) {
    return NextResponse.json(
      { error: { code: "PROFILE_UPDATE_FAILED", message: error.message } },
      { status: 400 },
    );
  }

  return NextResponse.json({ profile }, { status: 200 });
}
