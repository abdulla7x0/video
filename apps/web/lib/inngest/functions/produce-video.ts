import {
  buildCreditIdempotencyKey,
  runCreativeDirectorAgent,
  runScriptwriterAgent,
  runStoryboardAgent,
} from "@ai-video-studio/ai-orchestrator";
import { DATABASE_TABLES, type ProjectRow } from "@ai-video-studio/database";
import type { StyleProfileAnalysis } from "@ai-video-studio/shared-types";
import { getStudioBySlug } from "@ai-video-studio/studio-config";
import { resolveProviderCredential } from "@/lib/ai/api-keys";
import { createGeminiProvider } from "@/lib/ai/gemini";
import {
  createElevenLabsProvider,
  createFalVideoProvider,
  getModelRegistry,
} from "@/lib/ai/providers";
import { getServerEnv } from "@/lib/env";
import { isR2Configured, uploadBufferToR2 } from "@/lib/storage/r2";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { inngest } from "../client";

interface GenerationRequestedEventData {
  generationJobId: string;
  projectId: string;
  userId: string;
  preferredModelId?: string;
}

interface SceneRegenerateEventData {
  sceneId: string;
  projectId: string;
  userId: string;
  generationJobId?: string;
}

export const produceVideoWorkflow = inngest.createFunction(
  {
    id: "produce-video-pipeline",
    retries: 3,
    onFailure: async ({ event, error }) => {
      const data = event.data.event.data as GenerationRequestedEventData;
      const admin = createServiceRoleSupabaseClient();

      const { data: job } = await admin
        .from(DATABASE_TABLES.generationJobs)
        .select("estimated_credits, status")
        .eq("id", data.generationJobId)
        .maybeSingle<{ estimated_credits: number | null; status: string }>();

      if (job && job.status !== "cancelled" && job.status !== "completed") {
        await admin
          .from(DATABASE_TABLES.generationJobs)
          .update({
            status: "failed",
            error_message: error.message.slice(0, 1000),
          })
          .eq("id", data.generationJobId);

        if (job.estimated_credits && job.estimated_credits > 0) {
          await admin.rpc("refund_credits", {
            p_user_id: data.userId,
            p_amount: job.estimated_credits,
            p_description: `Automatic refund for failed job ${data.generationJobId}`,
            p_reference_id: data.generationJobId,
            p_idempotency_key: buildCreditIdempotencyKey("refund", data.generationJobId),
          });
        }
      }
    },
  },
  { event: "video/generation.requested" },
  async ({ event, step }) => {
    const data = event.data as GenerationRequestedEventData;
    const env = getServerEnv();
    const webhookBase = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    const falWebhookUrl = `${webhookBase}/api/v1/webhooks/fal`;

    const context = await step.run("load-project-and-mark-scripting", async () => {
      const admin = createServiceRoleSupabaseClient();
      const { data: project, error } = await admin
        .from(DATABASE_TABLES.projects)
        .select("*")
        .eq("id", data.projectId)
        .eq("user_id", data.userId)
        .single<ProjectRow>();

      if (error || !project) {
        throw new Error(`Project ${data.projectId} not found for job ${data.generationJobId}.`);
      }

      const { data: style } = await admin
        .from(DATABASE_TABLES.styleProfiles)
        .select("analysis")
        .eq("project_id", project.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle<{ analysis: StyleProfileAnalysis }>();

      await admin
        .from(DATABASE_TABLES.generationJobs)
        .update({ status: "scripting", stage: "scripting", progress: 15 })
        .eq("id", data.generationJobId);

      await admin
        .from(DATABASE_TABLES.projects)
        .update({ status: "processing" })
        .eq("id", project.id);

      return { project, styleProfile: style?.analysis ?? null };
    });

    const storyboardResult = await step.run("generate-script-and-storyboard", async () => {
      const geminiCred = await resolveProviderCredential("gemini", data.userId);
      if (!geminiCred) {
        throw new Error(
          "No Gemini API key configured. Add one in Dashboard → API Keys or set GEMINI_API_KEY.",
        );
      }

      const studio = getStudioBySlug(context.project.studio_slug ?? "documentary");
      if (!studio) {
        throw new Error(`Unknown studio slug: ${context.project.studio_slug}`);
      }

      const gemini = createGeminiProvider({
        apiKey: geminiCred.apiKey,
        defaultModel: geminiCred.defaultModel,
      });
      const plan = await runCreativeDirectorAgent({
        provider: gemini,
        studio,
        title: context.project.title,
        idea: context.project.prompt,
        styleProfile: context.styleProfile,
        settings: context.project.settings,
      });

      const script = await runScriptwriterAgent({
        provider: gemini,
        studio,
        title: context.project.title,
        idea: context.project.prompt,
        plan,
        styleProfile: context.styleProfile,
        settings: context.project.settings,
      });

      const storyboard = await runStoryboardAgent({
        provider: gemini,
        studio,
        script,
        plan,
        styleProfile: context.styleProfile,
        settings: context.project.settings,
      });

      const admin = createServiceRoleSupabaseClient();
      const { data: latestScript } = await admin
        .from(DATABASE_TABLES.scripts)
        .select("version")
        .eq("project_id", context.project.id)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle<{ version: number }>();

      const { data: latestBoard } = await admin
        .from(DATABASE_TABLES.storyboards)
        .select("version")
        .eq("project_id", context.project.id)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle<{ version: number }>();

      await admin.from(DATABASE_TABLES.scripts).insert({
        project_id: context.project.id,
        version: (latestScript?.version ?? 0) + 1,
        content: { plan, script },
      });

      const { data: savedBoard, error: boardErr } = await admin
        .from(DATABASE_TABLES.storyboards)
        .insert({
          project_id: context.project.id,
          version: (latestBoard?.version ?? 0) + 1,
          content: storyboard,
        })
        .select("id")
        .single<{ id: string }>();

      if (boardErr || !savedBoard) {
        throw new Error(boardErr?.message ?? "Failed to save storyboard.");
      }

      const { data: savedScenes, error: scenesErr } = await admin
        .from(DATABASE_TABLES.scenes)
        .insert(
          storyboard.scenes.map((scene) => ({
            project_id: context.project.id,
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
            },
          })),
        )
        .select("id, scene_number, prompt, duration_seconds");

      if (scenesErr) {
        throw new Error(scenesErr.message);
      }

      await admin
        .from(DATABASE_TABLES.generationJobs)
        .update({ status: "generating_scenes", stage: "generating_scenes", progress: 40 })
        .eq("id", data.generationJobId);

      return { script, scenes: savedScenes ?? [] };
    });

    await step.run("submit-scene-video-jobs", async () => {
      const falCred = await resolveProviderCredential("fal", data.userId);
      if (!falCred) {
        throw new Error(
          "No fal.ai API key configured. Add one in Dashboard → API Keys or set FAL_KEY.",
        );
      }

      const registry = getModelRegistry();
      const aspectRatio = context.project.settings.aspectRatio ?? "16:9";
      const resolution = context.project.settings.resolution ?? "720p";
      const model = registry.selectModel({
        preferredModelId: data.preferredModelId,
        aspectRatio,
        resolution,
      });
      if (!model) {
        throw new Error(`No compatible video model found for ${aspectRatio} ${resolution}.`);
      }

      const fal = createFalVideoProvider({ apiKey: falCred.apiKey });
      const admin = createServiceRoleSupabaseClient();

      for (const scene of storyboardResult.scenes) {
        const submission = await fal.submitVideoJob({
          modelId: model.modelId,
          prompt: scene.prompt,
          durationSeconds: scene.duration_seconds ?? 8,
          aspectRatio,
          resolution,
          webhookUrl: falWebhookUrl,
        });

        await admin.from(DATABASE_TABLES.providerTasks).insert({
          generation_job_id: data.generationJobId,
          provider: submission.provider,
          model_id: submission.modelId,
          provider_request_id: submission.providerRequestId,
          status: submission.status,
          input: {
            sceneId: scene.id,
            sceneNumber: scene.scene_number,
            prompt: scene.prompt,
          },
        });

        await admin
          .from(DATABASE_TABLES.scenes)
          .update({ status: "generating" })
          .eq("id", scene.id);
      }
    });

    await step.run("generate-narration-audio", async () => {
      const audioCred = await resolveProviderCredential("elevenlabs", data.userId);
      if (!audioCred || !isR2Configured()) {
        return { skipped: true };
      }

      const voiceId = context.project.settings.voiceId;
      if (!voiceId) {
        return { skipped: true, reason: "no_voice_id" };
      }

      const fullNarration = storyboardResult.script.segments
        .map((seg) => seg.narration)
        .join(" ")
        .trim();

      if (!fullNarration) {
        return { skipped: true, reason: "empty_narration" };
      }

      const admin = createServiceRoleSupabaseClient();
      await admin
        .from(DATABASE_TABLES.generationJobs)
        .update({ status: "generating_audio", stage: "generating_audio", progress: 70 })
        .eq("id", data.generationJobId);

      const audioProvider = createElevenLabsProvider({ apiKey: audioCred.apiKey });
      const speech = await audioProvider.synthesizeSpeech({
        text: fullNarration,
        voiceId,
        language: context.project.settings.language ?? "en",
      });

      const storageKey = `users/${data.userId}/projects/${data.projectId}/audio/${data.generationJobId}-narration.mp3`;
      await uploadBufferToR2({
        storageKey,
        body: speech.audioBuffer,
        contentType: speech.mimeType,
      });

      await admin.from(DATABASE_TABLES.mediaAssets).insert({
        project_id: data.projectId,
        asset_type: "narration_audio",
        storage_key: storageKey,
        metadata: {
          provider: speech.provider,
          voiceId,
          generationJobId: data.generationJobId,
        },
      });

      return { storageKey };
    });

    await step.run("queue-render-job", async () => {
      const admin = createServiceRoleSupabaseClient();
      await admin.from(DATABASE_TABLES.renderJobs).insert({
        project_id: data.projectId,
        generation_job_id: data.generationJobId,
        status: "queued",
        settings: context.project.settings,
      });

      await admin
        .from(DATABASE_TABLES.generationJobs)
        .update({ status: "assembling", stage: "awaiting_clips_and_render", progress: 80 })
        .eq("id", data.generationJobId);
    });

    return { generationJobId: data.generationJobId, status: "awaiting_clips_and_render" };
  },
);

export const regenerateSceneWorkflow = inngest.createFunction(
  {
    id: "regenerate-single-scene",
    retries: 2,
  },
  { event: "video/scene.regenerate" },
  async ({ event, step }) => {
    const data = event.data as SceneRegenerateEventData;
    const env = getServerEnv();
    const falWebhookUrl = `${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/api/v1/webhooks/fal`;

    await step.run("resubmit-scene", async () => {
      const admin = createServiceRoleSupabaseClient();
      const { data: scene } = await admin
        .from(DATABASE_TABLES.scenes)
        .select("id, scene_number, prompt, duration_seconds, project_id")
        .eq("id", data.sceneId)
        .eq("project_id", data.projectId)
        .single();

      if (!scene) {
        throw new Error(`Scene ${data.sceneId} not found.`);
      }

      const { data: project } = await admin
        .from(DATABASE_TABLES.projects)
        .select("settings")
        .eq("id", data.projectId)
        .single<Pick<ProjectRow, "settings">>();

      const aspectRatio = project?.settings.aspectRatio ?? "16:9";
      const resolution = project?.settings.resolution ?? "720p";
      const model = getModelRegistry().selectModel({ aspectRatio, resolution });
      if (!model) {
        throw new Error("No compatible video model configured for scene regeneration.");
      }

      const falCred = await resolveProviderCredential("fal", data.userId);
      if (!falCred) {
        throw new Error(
          "No fal.ai API key configured. Add one in Dashboard → API Keys or set FAL_KEY.",
        );
      }
      const fal = createFalVideoProvider({ apiKey: falCred.apiKey });
      const submission = await fal.submitVideoJob({
        modelId: model.modelId,
        prompt: scene.prompt,
        durationSeconds: scene.duration_seconds ?? 8,
        aspectRatio,
        resolution,
        webhookUrl: falWebhookUrl,
      });

      if (data.generationJobId) {
        await admin.from(DATABASE_TABLES.providerTasks).insert({
          generation_job_id: data.generationJobId,
          provider: submission.provider,
          model_id: submission.modelId,
          provider_request_id: submission.providerRequestId,
          status: submission.status,
          input: {
            sceneId: scene.id,
            sceneNumber: scene.scene_number,
            prompt: scene.prompt,
            regeneration: true,
          },
        });
      }

      await admin
        .from(DATABASE_TABLES.scenes)
        .update({ status: "generating" })
        .eq("id", scene.id);
    });

    return { sceneId: data.sceneId, status: "submitted" };
  },
);
