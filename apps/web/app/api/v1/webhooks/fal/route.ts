import { NextResponse, type NextRequest } from "next/server";
import { verifyHmacSignature } from "@ai-video-studio/ai-orchestrator";
import { DATABASE_TABLES } from "@ai-video-studio/database";
import { getServerEnv } from "@/lib/env";
import { isR2Configured, uploadBufferToR2 } from "@/lib/storage/r2";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";

interface FalWebhookPayload {
  request_id?: string;
  status?: string;
  error?: string;
  payload?: {
    video?: {
      url?: string;
      content_type?: string;
    };
  };
}

/**
 * Verified, idempotent fal.ai completion webhook.
 * Downloads completed video clips into private Cloudflare R2 storage
 * rather than treating temporary external URLs as final completion.
 */
export async function POST(request: NextRequest) {
  const env = getServerEnv();
  if (!env.WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: { code: "WEBHOOK_SECRET_MISSING", message: "WEBHOOK_SECRET is not configured." } },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const signature =
    request.headers.get("x-fal-signature") ?? request.headers.get("x-webhook-signature");

  if (
    !verifyHmacSignature({
      rawBody,
      signatureHeader: signature,
      secret: env.WEBHOOK_SECRET,
    })
  ) {
    return NextResponse.json(
      { error: { code: "INVALID_SIGNATURE", message: "Webhook signature verification failed." } },
      { status: 401 },
    );
  }

  let body: FalWebhookPayload;
  try {
    body = JSON.parse(rawBody) as FalWebhookPayload;
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Webhook body must be valid JSON." } },
      { status: 400 },
    );
  }

  const requestId = body.request_id?.trim();
  if (!requestId) {
    return NextResponse.json(
      { error: { code: "MISSING_REQUEST_ID", message: "request_id is required." } },
      { status: 400 },
    );
  }

  const admin = createServiceRoleSupabaseClient();

  // Idempotency guard using unique (provider, event_id)
  const eventId = `${requestId}:${body.status ?? "unknown"}`;
  const { error: dedupeErr } = await admin.from(DATABASE_TABLES.webhookEvents).insert({
    provider: "fal",
    event_id: eventId,
    processed_at: new Date().toISOString(),
    payload: body,
  });

  if (dedupeErr) {
    // Duplicate webhook already processed
    return NextResponse.json({ received: true, deduplicated: true }, { status: 200 });
  }

  const { data: task } = await admin
    .from(DATABASE_TABLES.providerTasks)
    .select("id, generation_job_id, input")
    .eq("provider", "fal")
    .eq("provider_request_id", requestId)
    .maybeSingle<{
      id: string;
      generation_job_id: string;
      input: { sceneId?: string; sceneNumber?: number };
    }>();

  if (!task) {
    return NextResponse.json({ received: true, ignored: "unknown_task" }, { status: 200 });
  }

  const sceneId = task.input?.sceneId;
  const videoUrl = body.payload?.video?.url;

  if (body.status === "OK" && videoUrl) {
    let storageKey: string | null = null;
    if (isR2Configured()) {
      const { data: job } = await admin
        .from(DATABASE_TABLES.generationJobs)
        .select("user_id, project_id")
        .eq("id", task.generation_job_id)
        .maybeSingle<{ user_id: string; project_id: string }>();

      if (job) {
        const clipRes = await fetch(videoUrl);
        if (!clipRes.ok) {
          throw new Error(`Failed to fetch completed fal clip (HTTP ${clipRes.status}).`);
        }
        const bytes = new Uint8Array(await clipRes.arrayBuffer());
        storageKey = `users/${job.user_id}/projects/${job.project_id}/clips/${requestId}.mp4`;
        await uploadBufferToR2({
          storageKey,
          body: bytes,
          contentType: body.payload?.video?.content_type ?? "video/mp4",
        });

        await admin.from(DATABASE_TABLES.mediaAssets).insert({
          project_id: job.project_id,
          scene_id: sceneId ?? null,
          asset_type: "video_clip",
          storage_key: storageKey,
          metadata: { provider: "fal", provider_request_id: requestId },
        });
      }
    }

    await admin
      .from(DATABASE_TABLES.providerTasks)
      .update({
        status: "completed",
        output: { ...body, copied_to_r2_key: storageKey },
      })
      .eq("id", task.id);

    if (sceneId) {
      await admin
        .from(DATABASE_TABLES.scenes)
        .update({ status: "completed" })
        .eq("id", sceneId);
    }
  } else {
    await admin
      .from(DATABASE_TABLES.providerTasks)
      .update({ status: "failed", output: body })
      .eq("id", task.id);

    if (sceneId) {
      await admin.from(DATABASE_TABLES.scenes).update({ status: "failed" }).eq("id", sceneId);
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
