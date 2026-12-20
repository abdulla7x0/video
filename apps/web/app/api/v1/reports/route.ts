import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

const bodySchema = z.object({
  skillSlug: z.string().trim().min(2).max(80),
  reason: z.string().trim().min(3).max(120),
  details: z.string().trim().max(1000).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please provide a valid reason." } },
      { status: 400 },
    );
  }

  const { data: skill } = await auth.supabase
    .from("skills")
    .select("id")
    .eq("slug", parsed.data.skillSlug)
    .maybeSingle();

  const { error } = await auth.supabase.from("reports").insert({
    reporter_id: auth.user.id,
    skill_id: skill?.id ?? null,
    reason: parsed.data.reason,
    details: parsed.data.details ?? null,
    status: "open",
  });

  if (error) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Failed to submit report." } },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
