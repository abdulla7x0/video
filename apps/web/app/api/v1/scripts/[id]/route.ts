import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

const patchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  hook: z.string().max(2000).optional(),
  cta: z.string().max(2000).optional(),
  scenes: z.array(z.record(z.unknown())).max(100).optional(),
  contentMarkdown: z.string().max(100000).optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;
  const { id } = await context.params;

  const { data, error } = await auth.supabase
    .from("scripts")
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Script not found." } },
      { status: 404 },
    );
  }
  return NextResponse.json({ script: data });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;
  const { id } = await context.params;

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid update payload." } },
      { status: 400 },
    );
  }

  const payload: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) payload.title = parsed.data.title;
  if (parsed.data.hook !== undefined) payload.hook = parsed.data.hook;
  if (parsed.data.cta !== undefined) payload.cta = parsed.data.cta;
  if (parsed.data.scenes !== undefined) payload.scenes = parsed.data.scenes;
  if (parsed.data.contentMarkdown !== undefined) payload.content_markdown = parsed.data.contentMarkdown;

  const { data, error } = await auth.supabase
    .from("scripts")
    .update(payload)
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Failed to update script." } },
      { status: 500 },
    );
  }
  return NextResponse.json({ script: data });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;
  const { id } = await context.params;

  await auth.supabase.from("scripts").delete().eq("id", id).eq("user_id", auth.user.id);
  return NextResponse.json({ ok: true });
}
