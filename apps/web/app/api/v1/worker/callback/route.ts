import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  buildPlatformCreditIdempotencyKey,
  canTransitionPlatformJobState,
  PLATFORM_JOB_STATES,
  verifyWorkerCallback,
  type PlatformJobState,
} from "@ai-video-studio/ai-orchestrator";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";

const callbackSchema = z.object({
  jobId: z.string().uuid(),
  nextStatus: z.enum(PLATFORM_JOB_STATES),
  progress: z.number().int().min(0).max(100),
  actualPlatformCredits: z.number().int().nonnegative().optional(),
  errorMessage: z.string().max(1000).optional(),
  stepType: z.string().max(80).optional(),
  provider: z.string().max(60).optional(),
  model: z.string().max(120).optional(),
  externalRequestId: z.string().max(200).optional(),
});

export async function POST(request: NextRequest) {
  const secret = process.env.WORKER_CALLBACK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: { code: "NOT_CONFIGURED", message: "WORKER_CALLBACK_SECRET is not configured." } },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-worker-signature");
  if (!verifyWorkerCallback(rawBody, signature, secret)) {
    return NextResponse.json(
      { error: { code: "INVALID_SIGNATURE", message: "Invalid worker callback signature." } },
      { status: 401 },
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Malformed callback payload." } },
      { status: 400 },
    );
  }

  const parsed = callbackSchema.safeParse(parsedBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid callback fields." } },
      { status: 400 },
    );
  }

  const admin = createServiceRoleSupabaseClient();
  const { data: job } = await admin
    .from("generation_jobs")
    .select("id, user_id, status, estimated_platform_credits")
    .eq("id", parsed.data.jobId)
    .maybeSingle();

  if (!job) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Job not found." } },
      { status: 404 },
    );
  }

  const currentStatus = job.status as PlatformJobState;
  if (
    currentStatus !== parsed.data.nextStatus &&
    !canTransitionPlatformJobState(currentStatus, parsed.data.nextStatus)
  ) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_TRANSITION",
          message: `Cannot transition job from "${currentStatus}" to "${parsed.data.nextStatus}".`,
        },
      },
      { status: 409 },
    );
  }

  await admin
    .from("generation_jobs")
    .update({
      status: parsed.data.nextStatus,
      progress: parsed.data.progress,
      actual_platform_credits: parsed.data.actualPlatformCredits ?? 0,
      error_message: parsed.data.errorMessage ?? null,
      completed_at: parsed.data.nextStatus === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", job.id);

  if (parsed.data.stepType) {
    await admin.from("job_steps").insert({
      job_id: job.id,
      step_type: parsed.data.stepType,
      status:
        parsed.data.nextStatus === "failed"
          ? "failed"
          : parsed.data.nextStatus === "completed"
            ? "completed"
            : "running",
      provider: parsed.data.provider ?? null,
      model: parsed.data.model ?? null,
      external_request_id: parsed.data.externalRequestId ?? null,
    });
  }

  // Reconcile or refund reserved platform credits strictly via service_role RPCs.
  if (parsed.data.nextStatus === "completed" && parsed.data.actualPlatformCredits !== undefined) {
    await admin.rpc("reconcile_credits", {
      p_user_id: job.user_id,
      p_reserved: job.estimated_platform_credits,
      p_actual: parsed.data.actualPlatformCredits,
      p_reference_id: job.id,
      p_idempotency_key: buildPlatformCreditIdempotencyKey("reconcile", job.id),
    });
  } else if (parsed.data.nextStatus === "failed" && job.estimated_platform_credits > 0) {
    await admin.rpc("refund_credits", {
      p_user_id: job.user_id,
      p_amount: job.estimated_platform_credits,
      p_reason: "job_failure_refund",
      p_reference_id: job.id,
      p_idempotency_key: buildPlatformCreditIdempotencyKey("refund", job.id),
    });
  }

  return NextResponse.json({ ok: true, status: parsed.data.nextStatus });
}
