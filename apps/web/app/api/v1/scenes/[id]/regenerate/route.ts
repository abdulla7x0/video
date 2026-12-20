import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES } from "@ai-video-studio/database";
import { uuidSchema } from "@ai-video-studio/validation";
import { inngest } from "@/lib/inngest/client";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * Retries a single scene without restarting the entire project pipeline.
 */
export async function POST(_request: NextRequest, { params }: RouteParams) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "Scene ID must be a valid UUID." } },
      { status: 400 },
    );
  }

  const { data: scene } = await auth.supabase
    .from(DATABASE_TABLES.scenes)
    .select("id, project_id, status")
    .eq("id", id)
    .maybeSingle<{ id: string; project_id: string; status: string }>();

  if (!scene) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Scene not found." } },
      { status: 404 },
    );
  }

  const admin = createServiceRoleSupabaseClient();
  const { data: latestJob } = await admin
    .from(DATABASE_TABLES.generationJobs)
    .select("id")
    .eq("project_id", scene.project_id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string }>();

  await admin
    .from(DATABASE_TABLES.scenes)
    .update({ status: "retrying" })
    .eq("id", scene.id);

  await inngest.send({
    name: "video/scene.regenerate",
    data: {
      sceneId: scene.id,
      projectId: scene.project_id,
      userId: auth.user.id,
      generationJobId: latestJob?.id,
    },
  });

  return NextResponse.json({ sceneId: scene.id, status: "retrying" }, { status: 202 });
}
