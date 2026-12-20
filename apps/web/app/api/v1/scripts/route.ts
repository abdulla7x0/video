import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getServerEntitlements } from "@/lib/entitlements";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

const sceneSchema = z.object({
  id: z.string(),
  sceneNumber: z.number().int().min(1),
  durationSec: z.number().min(1).max(300),
  narration: z.string().max(4000),
  onScreenText: z.string().max(500),
  visualDescription: z.string().max(2000),
  cameraNotes: z.string().max(1000),
  sfxMusic: z.string().max(1000),
});

const createScriptSchema = z.object({
  skillSlug: z.string().trim().min(2).max(80),
  title: z.string().trim().min(1).max(200),
  topic: z.string().trim().min(1).max(2000),
  targetLength: z.enum(["30s", "60s", "3min", "8min"]),
  tone: z.string().trim().min(1).max(80),
  language: z.string().trim().min(1).max(80),
  audience: z.string().trim().max(200).optional(),
  referenceNotes: z.string().trim().max(4000).optional(),
  hook: z.string().max(2000).optional(),
  cta: z.string().max(2000).optional(),
  scenes: z.array(sceneSchema).max(100),
  contentMarkdown: z.string().max(100000),
  providerUsed: z.string().max(60).optional(),
  modelUsed: z.string().max(160).optional(),
  estimatedTokens: z.number().int().min(0).optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const q = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";

  const { data, error } = await auth.supabase
    .from("scripts")
    .select("*")
    .eq("user_id", auth.user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not load saved scripts." } },
      { status: 500 },
    );
  }

  const rows = (data ?? []).filter((row) => {
    if (!q) return true;
    const hay = `${row.title} ${row.topic} ${row.skill_slug}`.toLowerCase();
    return hay.includes(q);
  });

  return NextResponse.json({ scripts: rows });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const parsed = createScriptSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid script payload." } },
      { status: 400 },
    );
  }

  const entitlements = await getServerEntitlements();
  if (!entitlements.hasPro) {
    const { count } = await auth.supabase
      .from("scripts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", auth.user.id);
    if ((count ?? 0) >= entitlements.savedScriptsLimit) {
      return NextResponse.json(
        {
          error: {
            code: "SCRIPT_LIMIT_REACHED",
            message: `Free accounts can save up to ${entitlements.savedScriptsLimit} scripts. Upgrade to Pro ($5/mo) for unlimited saved scripts.`,
          },
        },
        { status: 403 },
      );
    }
  }

  const d = parsed.data;
  const { data, error } = await auth.supabase
    .from("scripts")
    .insert({
      user_id: auth.user.id,
      skill_slug: d.skillSlug,
      title: d.title,
      topic: d.topic,
      target_length: d.targetLength,
      tone: d.tone,
      language: d.language,
      audience: d.audience ?? null,
      reference_notes: d.referenceNotes ?? null,
      hook: d.hook ?? null,
      cta: d.cta ?? null,
      scenes: d.scenes,
      content_markdown: d.contentMarkdown,
      provider_used: d.providerUsed ?? null,
      model_used: d.modelUsed ?? null,
      estimated_tokens: d.estimatedTokens ?? null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not save script." } },
      { status: 500 },
    );
  }

  return NextResponse.json({ script: data }, { status: 201 });
}
