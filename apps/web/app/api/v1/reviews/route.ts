import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

const reviewSchema = z.object({
  skillSlug: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(100).optional(),
  body: z.string().trim().max(1500).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Rating must be 1–5." } },
      { status: 400 },
    );
  }

  const { data: skill } = await auth.supabase
    .from("skills")
    .select("id")
    .eq("slug", parsed.data.skillSlug)
    .maybeSingle();

  if (!skill?.id) {
    return NextResponse.json(
      { error: { code: "NOT_IN_DB", message: "Reviews require the skill to be seeded in Supabase." } },
      { status: 404 },
    );
  }

  const { data, error } = await auth.supabase
    .from("reviews")
    .upsert(
      {
        skill_id: skill.id,
        user_id: auth.user.id,
        rating: parsed.data.rating,
        title: parsed.data.title ?? null,
        body: parsed.data.body ?? null,
      },
      { onConflict: "skill_id,user_id" },
    )
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not save review." } },
      { status: 500 },
    );
  }

  return NextResponse.json({ review: data });
}
