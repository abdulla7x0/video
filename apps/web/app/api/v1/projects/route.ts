import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES, type ProjectRow } from "@ai-video-studio/database";
import { createProjectSchema } from "@ai-video-studio/validation";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

export async function GET() {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { data: projects, error } = await auth.supabase
    .from(DATABASE_TABLES.projects)
    .select("*")
    .eq("user_id", auth.user.id)
    .order("updated_at", { ascending: false })
    .returns<ProjectRow[]>();

  if (error) {
    return NextResponse.json(
      { error: { code: "PROJECTS_FETCH_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({ projects: projects ?? [] }, { status: 200 });
}

export async function POST(request: NextRequest) {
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

  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid project payload.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const { data: studio } = await auth.supabase
    .from(DATABASE_TABLES.studios)
    .select("id")
    .eq("slug", parsed.data.studio_slug)
    .maybeSingle<{ id: string }>();

  const { data: project, error } = await auth.supabase
    .from(DATABASE_TABLES.projects)
    .insert({
      user_id: auth.user.id,
      studio_id: studio?.id ?? null,
      studio_slug: parsed.data.studio_slug,
      title: parsed.data.title,
      prompt: parsed.data.prompt,
      settings: parsed.data.settings,
      status: "draft",
    })
    .select("*")
    .single<ProjectRow>();

  if (error) {
    return NextResponse.json(
      { error: { code: "PROJECT_CREATE_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({ project }, { status: 201 });
}
