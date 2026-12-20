import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES, type GenerationJobRow } from "@ai-video-studio/database";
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
      { error: { code: "INVALID_ID", message: "Generation job ID must be a valid UUID." } },
      { status: 400 },
    );
  }

  const { data: job } = await auth.supabase
    .from(DATABASE_TABLES.generationJobs)
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle<GenerationJobRow>();

  if (!job) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Generation job not found." } },
      { status: 404 },
    );
  }

  const { data: scenes } = await auth.supabase
    .from(DATABASE_TABLES.scenes)
    .select("id, scene_number, status, duration_seconds")
    .eq("project_id", job.project_id)
    .order("scene_number", { ascending: true });

  return NextResponse.json({ job, scenes: scenes ?? [] }, { status: 200 });
}
