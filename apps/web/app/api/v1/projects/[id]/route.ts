import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES, type ProjectRow } from "@ai-video-studio/database";
import { updateProjectSchema, uuidSchema } from "@ai-video-studio/validation";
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

  const { data: project, error } = await auth.supabase
    .from(DATABASE_TABLES.projects)
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle<ProjectRow>();

  if (error) {
    return NextResponse.json(
      { error: { code: "PROJECT_FETCH_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  if (!project) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Project not found." } },
      { status: 404 },
    );
  }

  return NextResponse.json({ project }, { status: 200 });
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "Project ID must be a valid UUID." } },
      { status: 400 },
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

  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid project update payload.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const { data: project, error } = await auth.supabase
    .from(DATABASE_TABLES.projects)
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("*")
    .maybeSingle<ProjectRow>();

  if (error) {
    return NextResponse.json(
      { error: { code: "PROJECT_UPDATE_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  if (!project) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Project not found." } },
      { status: 404 },
    );
  }

  return NextResponse.json({ project }, { status: 200 });
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "Project ID must be a valid UUID." } },
      { status: 400 },
    );
  }

  const { data: deleted, error } = await auth.supabase
    .from(DATABASE_TABLES.projects)
    .delete()
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error) {
    return NextResponse.json(
      { error: { code: "PROJECT_DELETE_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  if (!deleted) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Project not found." } },
      { status: 404 },
    );
  }

  return NextResponse.json({ deleted: true, id: deleted.id }, { status: 200 });
}
