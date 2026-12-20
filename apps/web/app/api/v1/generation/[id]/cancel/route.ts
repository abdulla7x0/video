import { NextResponse, type NextRequest } from "next/server";
import {
  buildCreditIdempotencyKey,
  canTransitionJobStatus,
} from "@ai-video-studio/ai-orchestrator";
import { DATABASE_TABLES, type GenerationJobRow } from "@ai-video-studio/database";
import { uuidSchema } from "@ai-video-studio/validation";
import { resolveProviderCredential } from "@/lib/ai/api-keys";
import { createFalVideoProvider } from "@/lib/ai/providers";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(_request: NextRequest, { params }: RouteParams) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "Generation job ID must be a valid UUID." } },
      { status: 400 },
    );
  }

  const admin = createServiceRoleSupabaseClient();
  const { data: job } = await admin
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

  if (!canTransitionJobStatus(job.status, "cancelled")) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_TRANSITION",
          message: `Cannot cancel job in status '${job.status}'.`,
        },
      },
      { status: 409 },
    );
  }

  // Best-effort cancellation of queued external provider tasks
  const { data: tasks } = await admin
    .from(DATABASE_TABLES.providerTasks)
    .select("id, provider, model_id, provider_request_id, status")
    .eq("generation_job_id", job.id);

  const falCred = await resolveProviderCredential("fal", auth.user.id);
  if (falCred && tasks) {
    const fal = createFalVideoProvider({ apiKey: falCred.apiKey });
    for (const task of tasks) {
      if (
        task.provider === "fal" &&
        task.provider_request_id &&
        (task.status === "queued" || task.status === "in_progress")
      ) {
        await fal.cancelVideoJob(task.provider_request_id, task.model_id).catch(() => undefined);
      }
    }
  }

  const { data: updated } = await admin
    .from(DATABASE_TABLES.generationJobs)
    .update({ status: "cancelled", stage: "cancelled" })
    .eq("id", job.id)
    .select("*")
    .single<GenerationJobRow>();

  const hasCompletedTask = (tasks ?? []).some((t) => t.status === "completed");
  let refunded = false;
  if (!hasCompletedTask && job.estimated_credits && job.estimated_credits > 0) {
    await admin.rpc("refund_credits", {
      p_user_id: auth.user.id,
      p_amount: job.estimated_credits,
      p_description: `Refund for cancelled job ${job.id}`,
      p_reference_id: job.id,
      p_idempotency_key: buildCreditIdempotencyKey("refund", job.id),
    });
    refunded = true;
  }

  return NextResponse.json({ job: updated, refunded }, { status: 200 });
}
