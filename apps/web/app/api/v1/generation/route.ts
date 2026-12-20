import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { buildCreditIdempotencyKey } from "@ai-video-studio/ai-orchestrator";
import { calculateRequiredCredits } from "@ai-video-studio/billing";
import { DATABASE_TABLES, type GenerationJobRow } from "@ai-video-studio/database";
import { generationRequestSchema } from "@ai-video-studio/validation";
import { getModelRegistry } from "@/lib/ai/providers";
import { inngest } from "@/lib/inngest/client";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

/**
 * Starts an automatic video generation job asynchronously.
 * Validates capabilities, reserves credits atomically server-side,
 * enqueues durable Inngest workflow, and returns 202 immediately.
 */
export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const limit = checkRateLimit(`gen:${auth.user.id}`, { limit: 10, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many generation requests. Please wait." } },
      { status: 429 },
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

  const parsed = generationRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid generation request.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const req = parsed.data;
  const admin = createServiceRoleSupabaseClient();

  // Idempotency check: return existing job if the client retried the same request key.
  const { data: existingJob } = await admin
    .from(DATABASE_TABLES.generationJobs)
    .select("*")
    .eq("idempotency_key", req.idempotencyKey)
    .eq("user_id", auth.user.id)
    .maybeSingle<GenerationJobRow>();

  if (existingJob) {
    return NextResponse.json({ job: existingJob, deduplicated: true }, { status: 200 });
  }

  const model = getModelRegistry().selectModel({
    aspectRatio: req.settings.aspectRatio,
    resolution: req.settings.resolution,
  });

  if (!model) {
    return NextResponse.json(
      {
        error: {
          code: "NO_COMPATIBLE_MODEL",
          message: "No configured model supports the requested settings.",
        },
      },
      { status: 422 },
    );
  }

  const sceneCount = Math.max(2, Math.ceil(req.settings.durationSeconds / 8));
  const estimate = calculateRequiredCredits({
    sceneCount,
    durationSeconds: req.settings.durationSeconds,
    videoCostPerSecondUsd: model.costPerSecondUsd ?? 0.35,
    imageCostPerSceneUsd: 0.05,
    audioCostUsd: req.settings.voiceId ? Math.max(0.1, req.settings.durationSeconds * 0.005) : 0,
    renderAndStorageCostUsd: 0.25,
    expectedRetryFactor: req.settings.quality === "high" ? 1.25 : 1.15,
    costPerCreditUsd: 0.05,
    marginFactor: 1.5,
  });

  const { data: studio } = await admin
    .from(DATABASE_TABLES.studios)
    .select("id")
    .eq("slug", req.studio)
    .maybeSingle<{ id: string }>();

  const { data: project, error: projectErr } = await admin
    .from(DATABASE_TABLES.projects)
    .insert({
      user_id: auth.user.id,
      studio_id: studio?.id ?? null,
      studio_slug: req.studio,
      title: req.title,
      prompt: req.prompt,
      status: "queued",
      settings: req.settings,
    })
    .select("id")
    .single<{ id: string }>();

  if (projectErr || !project) {
    return NextResponse.json(
      { error: { code: "PROJECT_CREATE_FAILED", message: projectErr?.message ?? "Failed to create project." } },
      { status: 500 },
    );
  }

  const jobId = crypto.randomUUID();

  // Atomic server-side credit reservation (row lock + balance check + idempotency key)
  const { error: reserveErr } = await admin.rpc("reserve_credits", {
    p_user_id: auth.user.id,
    p_amount: estimate.requiredCredits,
    p_description: `Credit reservation for project ${req.title}`,
    p_reference_id: jobId,
    p_idempotency_key: buildCreditIdempotencyKey("reserve", jobId),
  });

  if (reserveErr) {
    await admin.from(DATABASE_TABLES.projects).delete().eq("id", project.id);
    return NextResponse.json(
      {
        error: {
          code: "CREDIT_RESERVATION_FAILED",
          message: reserveErr.message,
        },
      },
      { status: 402 },
    );
  }

  const { data: job, error: jobErr } = await admin
    .from(DATABASE_TABLES.generationJobs)
    .insert({
      id: jobId,
      user_id: auth.user.id,
      project_id: project.id,
      status: "queued",
      stage: "queued",
      progress: 0,
      estimated_credits: estimate.requiredCredits,
      idempotency_key: req.idempotencyKey,
    })
    .select("*")
    .single<GenerationJobRow>();

  if (jobErr || !job) {
    await admin.rpc("refund_credits", {
      p_user_id: auth.user.id,
      p_amount: estimate.requiredCredits,
      p_description: `Refund after failed job insert for ${jobId}`,
      p_reference_id: jobId,
      p_idempotency_key: buildCreditIdempotencyKey("refund", jobId),
    });
    return NextResponse.json(
      { error: { code: "JOB_CREATE_FAILED", message: jobErr?.message ?? "Failed to create generation job." } },
      { status: 500 },
    );
  }

  try {
    await inngest.send({
      name: "video/generation.requested",
      data: {
        generationJobId: job.id,
        projectId: project.id,
        userId: auth.user.id,
        preferredModelId: model.modelId,
      },
    });
  } catch (enqueueErr) {
    await admin
      .from(DATABASE_TABLES.generationJobs)
      .update({
        status: "failed",
        error_message: enqueueErr instanceof Error ? enqueueErr.message : "Failed to enqueue job.",
      })
      .eq("id", job.id);

    await admin.rpc("refund_credits", {
      p_user_id: auth.user.id,
      p_amount: estimate.requiredCredits,
      p_description: `Refund after enqueue failure for ${job.id}`,
      p_reference_id: job.id,
      p_idempotency_key: buildCreditIdempotencyKey("refund", job.id),
    });

    return NextResponse.json(
      {
        error: {
          code: "ENQUEUE_FAILED",
          message: "Could not enqueue background production workflow. Credits were refunded.",
        },
      },
      { status: 503 },
    );
  }

  return NextResponse.json({ job, estimate }, { status: 202 });
}
