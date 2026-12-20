import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { DATABASE_TABLES } from "@ai-video-studio/database";
import { uuidSchema } from "@ai-video-studio/validation";
import { recordAdminAuditLog } from "@/lib/admin/audit";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { isAuthFailure, requireApiAdmin } from "@/lib/supabase/auth-guards";

const updateStatusSchema = z
  .object({
    status: z.enum(["active", "suspended"]),
    reason: z.string().trim().min(3).max(400),
  })
  .strict();

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const auth = await requireApiAdmin();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "User ID must be a valid UUID." } },
      { status: 400 },
    );
  }

  if (id === auth.user.id) {
    return NextResponse.json(
      { error: { code: "SELF_ACTION_BLOCKED", message: "Admins cannot suspend their own account." } },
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

  const parsed = updateStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Provide status and reason." } },
      { status: 400 },
    );
  }

  const admin = createServiceRoleSupabaseClient();
  const { data: updated, error } = await admin
    .from(DATABASE_TABLES.profiles)
    .update({ status: parsed.data.status })
    .eq("id", id)
    .select("id, username, full_name, role, status")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { error: { code: "UPDATE_FAILED", message: error?.message ?? "User not found." } },
      { status: error ? 500 : 404 },
    );
  }

  await recordAdminAuditLog({
    adminUserId: auth.user.id,
    action: parsed.data.status === "suspended" ? "user_suspended" : "user_restored",
    targetType: "profile",
    targetId: id,
    details: { reason: parsed.data.reason },
  });

  return NextResponse.json({ user: updated }, { status: 200 });
}
