import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES } from "@ai-video-studio/database";
import { uuidSchema } from "@ai-video-studio/validation";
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
      { error: { code: "INVALID_ID", message: "Project ID must be a valid UUID." } },
      { status: 400 },
    );
  }

  const { data: project } = await auth.supabase
    .from(DATABASE_TABLES.projects)
    .select("id")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle<{ id: string }>();

  if (!project) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Project not found." } },
      { status: 404 },
    );
  }

  const [stylesRes, scriptsRes, boardsRes, scenesRes] = await Promise.all([
    auth.supabase
      .from(DATABASE_TABLES.styleProfiles)
      .select("*")
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
    auth.supabase
      .from(DATABASE_TABLES.scripts)
      .select("*")
      .eq("project_id", id)
      .order("version", { ascending: false }),
    auth.supabase
      .from(DATABASE_TABLES.storyboards)
      .select("*")
      .eq("project_id", id)
      .order("version", { ascending: false }),
    auth.supabase
      .from(DATABASE_TABLES.scenes)
      .select("*")
      .eq("project_id", id)
      .order("scene_number", { ascending: true }),
  ]);

  return NextResponse.json(
    {
      style_profiles: stylesRes.data ?? [],
      scripts: scriptsRes.data ?? [],
      storyboards: boardsRes.data ?? [],
      scenes: scenesRes.data ?? [],
    },
    { status: 200 },
  );
}
