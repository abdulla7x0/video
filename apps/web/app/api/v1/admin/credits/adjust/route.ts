import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { recordAdminAuditLog } from "@/lib/admin/audit";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { isAuthFailure, requireApiAdmin } from "@/lib/supabase/auth-guards";

const adminCreditAdjustSchema = z
  .object({
    userId: z.string().uuid(),
    amount: z.number().int().refine((v) => v !== 0, "Adjustment amount cannot be zero."),
    reason: z.string().trim().min(5).max(400),
    idempotencyKey: z.string().trim().min(8).max(128),
  })
  .strict();

export async function POST(request: NextRequest) {
  const auth = await requireApiAdmin();
  if (isAuthFailure(auth)) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } },
      { status: 400 },
    );
  }

  const parsed = adminCreditAdjustSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid credit adjustment request.",
          details: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const admin = createServiceRoleSupabaseClient();
  const { data, error } = await admin.rpc("grant_credits", {
    p_user_id: parsed.data.userId,
    p_amount: parsed.data.amount,
    p_type: "admin_adjustment",
    p_description: `Admin adjustment: ${parsed.data.reason}`,
    p_reference_id: null,
    p_idempotency_key: parsed.data.idempotencyKey,
  });

  if (error) {
    return NextResponse.json(
      { error: { code: "CREDIT_ADJUST_FAILED", message: error.message } },
      { status: 400 },
    );
  }

  await recordAdminAuditLog({
    adminUserId: auth.user.id,
    action: "credit_adjustment",
    targetType: "credit_wallet",
    targetId: parsed.data.userId,
    details: {
      amount: parsed.data.amount,
      reason: parsed.data.reason,
      idempotencyKey: parsed.data.idempotencyKey,
    },
  });

  return NextResponse.json({ result: data }, { status: 200 });
}
