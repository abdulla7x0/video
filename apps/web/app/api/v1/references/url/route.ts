import { NextResponse, type NextRequest } from "next/server";
import { DATABASE_TABLES, type ReferenceAssetRow } from "@ai-video-studio/database";
import { referenceUrlRequestSchema, validateReferenceUrl } from "@ai-video-studio/validation";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const limit = checkRateLimit(`ref-url:${auth.user.id}`, { limit: 30, windowMs: 60_000 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "URL validation rate limit exceeded." } },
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

  const parsed = referenceUrlRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid reference URL request.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const policy = validateReferenceUrl(parsed.data.url);
  if (!policy.allowed) {
    return NextResponse.json(
      {
        error: {
          code: "URL_REJECTED_UNSAFE",
          message: policy.reason,
        },
      },
      { status: 400 },
    );
  }

  const { data: project } = await auth.supabase
    .from(DATABASE_TABLES.projects)
    .select("id")
    .eq("id", parsed.data.project_id)
    .eq("user_id", auth.user.id)
    .maybeSingle<{ id: string }>();

  if (!project) {
    return NextResponse.json(
      { error: { code: "PROJECT_NOT_FOUND", message: "Target project not found." } },
      { status: 404 },
    );
  }

  const { data: reference, error } = await auth.supabase
    .from(DATABASE_TABLES.referenceAssets)
    .insert({
      project_id: parsed.data.project_id,
      user_id: auth.user.id,
      source_type: "url",
      original_url: policy.normalizedUrl ?? parsed.data.url,
      processing_status: policy.policyStatus === "requires_upload" ? "rejected" : "pending",
      url_policy_status: policy.policyStatus,
      rights_confirmed: true,
      rights_confirmed_at: new Date().toISOString(),
      metadata: {
        hostname: policy.hostname ?? null,
        policy_reason: policy.reason,
      },
    })
    .select("*")
    .single<ReferenceAssetRow>();

  if (error) {
    return NextResponse.json(
      { error: { code: "REFERENCE_CREATE_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      reference,
      policy,
    },
    { status: 201 },
  );
}
