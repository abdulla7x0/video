import { NextResponse } from "next/server";
import { DATABASE_TABLES } from "@ai-video-studio/database";
import { getProviderConfigurationStatus } from "@/lib/ai/providers";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { isAuthFailure, requireApiAdmin } from "@/lib/supabase/auth-guards";

export async function GET() {
  const auth = await requireApiAdmin();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const admin = createServiceRoleSupabaseClient();
  const [usersRes, projectsRes, completedJobsRes, failedJobsRes, allJobsRes] = await Promise.all([
    admin.from(DATABASE_TABLES.profiles).select("id", { count: "exact", head: true }),
    admin.from(DATABASE_TABLES.projects).select("id", { count: "exact", head: true }),
    admin
      .from(DATABASE_TABLES.generationJobs)
      .select("id", { count: "exact", head: true })
      .eq("status", "completed"),
    admin
      .from(DATABASE_TABLES.generationJobs)
      .select("id", { count: "exact", head: true })
      .eq("status", "failed"),
    admin.from(DATABASE_TABLES.generationJobs).select("id", { count: "exact", head: true }),
  ]);

  return NextResponse.json(
    {
      metrics: {
        totalUsers: usersRes.count ?? 0,
        totalProjects: projectsRes.count ?? 0,
        totalJobs: allJobsRes.count ?? 0,
        completedJobs: completedJobsRes.count ?? 0,
        failedJobs: failedJobsRes.count ?? 0,
      },
      providersConfigured: getProviderConfigurationStatus(),
    },
    { status: 200 },
  );
}
