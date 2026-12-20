import { NextResponse, type NextRequest } from "next/server";
import {
  runCreativeDirectorAgent,
  runScriptwriterAgent,
  runStoryboardAgent,
} from "@ai-video-studio/ai-orchestrator";
import { ProviderApiError } from "@ai-video-studio/ai-providers";
import { DATABASE_TABLES, type ProjectRow } from "@ai-video-studio/database";
import type { StyleProfileAnalysis } from "@ai-video-studio/shared-types";
import { getStudioBySlug } from "@ai-video-studio/studio-config";
import { uuidSchema } from "@ai-video-studio/validation";
import { resolveProviderCredential } from "@/lib/ai/api-keys";
import { createGeminiProvider } from "@/lib/ai/gemini";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * Runs Creative Director -> Scriptwriter -> Storyboard via Gemini
 * and persists versioned scripts, storyboards, and scene rows.
 */
export async function POST(_request: NextRequest, { params }: RouteParams) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const geminiCred = await resolveProviderCredential("gemini", auth.user.id);
  if (!geminiCred) {
    return NextResponse.json(
      {
        error: {
          code: "GEMINI_NOT_CONFIGURED",
          message:
            "No Gemini API key configured. Add your free Google AI Studio key in Dashboard → API Keys or set GEMINI_API_KEY on the server.",
        },
      },
      { status: 503 },
    );
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: { code: "INVALID_ID", message: "Project ID must be a valid UUID." } },
      { status: 400 },
    );
  }

  const { data: project } = await auth.supabase
    .from(DATABASE_TABLES.projects)
    .select("*")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle<ProjectRow>();

  if (!project) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Project not found." } },
      { status: 404 },
    );
  }

  const studio = getStudioBySlug(project.studio_slug ?? "documentary");
  if (!studio) {
    return NextResponse.json(
      { error: { code: "INVALID_STUDIO", message: "Project studio configuration not found." } },
      { status: 400 },
    );
  }

  const { data: latestStyle } = await auth.supabase
    .from(DATABASE_TABLES.styleProfiles)
    .select("analysis")
    .eq("project_id", project.id)
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ analysis: StyleProfileAnalysis }>();

  try {
    const provider = createGeminiProvider({
      apiKey: geminiCred.apiKey,
      defaultModel: geminiCred.defaultModel,
    });

    const plan = await runCreativeDirectorAgent({
      provider,
      studio,
      title: project.title,
      idea: project.prompt,
      styleProfile: latestStyle?.analysis ?? null,
      settings: project.settings,
    });

    const script = await runScriptwriterAgent({
      provider,
      studio,
      title: project.title,
      idea: project.prompt,
      plan,
      styleProfile: latestStyle?.analysis ?? null,
      settings: project.settings,
    });

    const storyboard = await runStoryboardAgent({
      provider,
      studio,
      script,
      plan,
      styleProfile: latestStyle?.analysis ?? null,
      settings: project.settings,
    });

    // Determine next version numbers
    const { data: latestScript } = await auth.supabase
      .from(DATABASE_TABLES.scripts)
      .select("version")
      .eq("project_id", project.id)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle<{ version: number }>();

    const { data: latestBoard } = await auth.supabase
      .from(DATABASE_TABLES.storyboards)
      .select("version")
      .eq("project_id", project.id)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle<{ version: number }>();

    const nextScriptVersion = (latestScript?.version ?? 0) + 1;
    const nextBoardVersion = (latestBoard?.version ?? 0) + 1;

    const { data: savedScript, error: scriptErr } = await auth.supabase
      .from(DATABASE_TABLES.scripts)
      .insert({
        project_id: project.id,
        version: nextScriptVersion,
        content: { plan, script },
      })
      .select("*")
      .single();

    if (scriptErr) {
      return NextResponse.json(
        { error: { code: "SCRIPT_SAVE_FAILED", message: scriptErr.message } },
        { status: 500 },
      );
    }

    const { data: savedBoard, error: boardErr } = await auth.supabase
      .from(DATABASE_TABLES.storyboards)
      .insert({
        project_id: project.id,
        version: nextBoardVersion,
        content: storyboard,
      })
      .select("*")
      .single<{ id: string; version: number; content: unknown }>();

    if (boardErr) {
      return NextResponse.json(
        { error: { code: "STORYBOARD_SAVE_FAILED", message: boardErr.message } },
        { status: 500 },
      );
    }

    const sceneRows = storyboard.scenes.map((scene) => ({
      project_id: project.id,
      storyboard_id: savedBoard.id,
      scene_number: scene.sceneNumber,
      prompt: scene.visualPrompt,
      duration_seconds: scene.durationSeconds,
      status: "pending",
      metadata: {
        role: scene.role,
        cameraDirection: scene.cameraDirection,
        continuityNotes: scene.continuityNotes,
        narrationSegment: scene.narrationSegment,
        transitionToNext: scene.transitionToNext,
        assetPrompts: scene.assetPrompts,
      },
    }));

    const { data: savedScenes, error: scenesErr } = await auth.supabase
      .from(DATABASE_TABLES.scenes)
      .insert(sceneRows)
      .select("*");

    if (scenesErr) {
      return NextResponse.json(
        { error: { code: "SCENES_SAVE_FAILED", message: scenesErr.message } },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        plan,
        script: savedScript,
        storyboard: savedBoard,
        scenes: savedScenes ?? [],
      },
      { status: 201 },
    );
  } catch (err) {
    const status = err instanceof ProviderApiError && err.retryable ? 502 : 500;
    return NextResponse.json(
      {
        error: {
          code: "PLANNING_FAILED",
          message: err instanceof Error ? err.message : "Intelligence pipeline failed.",
        },
      },
      { status },
    );
  }
}
