import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isAuthFailure, requireApiAdmin } from "@/lib/supabase/auth-guards";

const reviewSchema = z.object({
  decision: z.enum(["approved", "rejected", "quarantined"]),
  note: z.string().trim().max(500).optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiAdmin();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const { id } = await context.params;
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid moderation decision." } },
      { status: 400 },
    );
  }

  const { data, error } = await auth.supabase
    .from("skills")
    .update({ status: parsed.data.decision })
    .eq("id", id)
    .select("id, slug, status")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Skill not found." } },
      { status: 404 },
    );
  }

  await auth.supabase.from("audit_logs").insert({
    actor_id: auth.user.id,
    action: `skill.${parsed.data.decision}`,
    entity_type: "skill",
    entity_id: data.id,
    metadata: { slug: data.slug, note: parsed.data.note ?? null },
  });

  return NextResponse.json({ skill: data });
}
