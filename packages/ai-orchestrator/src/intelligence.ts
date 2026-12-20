import type { InlineMediaPart, TextIntelligenceProvider } from "@ai-video-studio/ai-providers";
import type { OutputSettings, StyleProfileAnalysis } from "@ai-video-studio/shared-types";
import type { StudioDefinition } from "@ai-video-studio/studio-config";
import {
  productionPlanSchema,
  scriptDocumentSchema,
  storyboardDocumentSchema,
  styleProfileAnalysisSchema,
  validateStoryboardIntegrity,
  type ProductionPlan,
  type ScriptDocument,
  type StoryboardDocument,
} from "@ai-video-studio/validation";

export function extractJsonFromModelText(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Agent 1: Reference Analyzer — extracts and Zod-validates a reusable style profile.
 */
export async function runReferenceAnalyzerAgent(input: {
  provider: TextIntelligenceProvider;
  mediaKeys: string[];
  mimeTypes: string[];
  inlineMedia: InlineMediaPart[];
  prompt?: string;
}): Promise<StyleProfileAnalysis> {
  const rawProfile = await input.provider.analyzeReferenceMedia({
    mediaKeys: input.mediaKeys,
    mimeTypes: input.mimeTypes,
    inlineMedia: input.inlineMedia,
    prompt: input.prompt,
  });
  return styleProfileAnalysisSchema.parse(rawProfile);
}

/**
 * Agent 2: Creative Director — produces a structured production plan aligned with studio identity.
 */
export async function runCreativeDirectorAgent(input: {
  provider: TextIntelligenceProvider;
  studio: StudioDefinition;
  title: string;
  idea: string;
  styleProfile?: StyleProfileAnalysis | null;
  settings: Partial<OutputSettings>;
}): Promise<ProductionPlan> {
  const targetDuration = input.settings.durationSeconds ?? input.studio.defaultSettings.durationSeconds;
  const targetScenes = Math.max(3, Math.min(20, Math.round(targetDuration / 8)));

  const result = await input.provider.generateText({
    systemInstruction:
      "You are a senior AI video creative director. Produce original production plans without copying copyrighted characters or creator branding. Respond ONLY with valid JSON.",
    responseMimeType: "application/json",
    temperature: 0.5,
    prompt: [
      `Studio: ${input.studio.name} (${input.studio.slug})`,
      `Visual identity: ${input.studio.productionGuidelines.visualIdentity}`,
      `Camera style: ${input.studio.productionGuidelines.cameraStyle}`,
      `Narration tone: ${input.studio.productionGuidelines.narrationTone}`,
      `Project title: ${input.title}`,
      `User idea: ${input.idea}`,
      `Target duration: ${targetDuration} seconds (~${targetScenes} scenes)`,
      input.styleProfile ? `Extracted reference style: ${JSON.stringify(input.styleProfile)}` : "",
      "Return JSON with exact keys:",
      `{
  "studioSlug": "${input.studio.slug}",
  "visualApproach": string,
  "narrativeArc": string,
  "hookStrategy": string,
  "targetSceneCount": number,
  "estimatedDurationSeconds": number,
  "pacingNotes": string,
  "continuityRules": string[]
}`,
    ]
      .filter(Boolean)
      .join("\n"),
  });

  const parsed = extractJsonFromModelText(result.text);
  return productionPlanSchema.parse(parsed);
}

/**
 * Agent 3: Scriptwriter — generates narration, visual cues, and hook/ending structure.
 */
export async function runScriptwriterAgent(input: {
  provider: TextIntelligenceProvider;
  studio: StudioDefinition;
  title: string;
  idea: string;
  plan: ProductionPlan;
  styleProfile?: StyleProfileAnalysis | null;
  settings: Partial<OutputSettings>;
}): Promise<ScriptDocument> {
  const language = input.settings.language ?? "en";
  const targetDuration =
    input.settings.durationSeconds ?? input.plan.estimatedDurationSeconds ?? 60;

  const result = await input.provider.generateText({
    systemInstruction:
      "You are an expert video scriptwriter. Write concise, accurate, original narration paced for spoken delivery (~2.4 words/sec). Respond ONLY with valid JSON.",
    responseMimeType: "application/json",
    temperature: 0.65,
    prompt: [
      `Studio: ${input.studio.name}`,
      `Narration tone: ${input.studio.productionGuidelines.narrationTone}`,
      `Language: ${language}`,
      `Target duration: ${targetDuration} seconds`,
      `Title: ${input.title}`,
      `Idea: ${input.idea}`,
      `Production plan: ${JSON.stringify(input.plan)}`,
      input.styleProfile ? `Reference style: ${JSON.stringify(input.styleProfile)}` : "",
      "Return JSON with exact keys:",
      `{
  "title": string,
  "hook": string,
  "narrationLanguage": "${language}",
  "estimatedReadSeconds": number,
  "segments": [
    {
      "order": number,
      "role": "hook" | "setup" | "explanation" | "demonstration" | "climax" | "ending",
      "narration": string,
      "visualCue": string,
      "onScreenText": string
    }
  ],
  "ending": string,
  "researchNotes": string[]
}`,
    ]
      .filter(Boolean)
      .join("\n"),
  });

  const parsed = extractJsonFromModelText(result.text);
  return scriptDocumentSchema.parse(parsed);
}

/**
 * Agent 4: Storyboard Generator — converts the script into retryable scene JSON and verifies integrity.
 */
export async function runStoryboardAgent(input: {
  provider: TextIntelligenceProvider;
  studio: StudioDefinition;
  script: ScriptDocument;
  plan: ProductionPlan;
  styleProfile?: StyleProfileAnalysis | null;
  settings: Partial<OutputSettings>;
}): Promise<StoryboardDocument> {
  const targetDuration =
    input.settings.durationSeconds ?? input.studio.defaultSettings.durationSeconds;
  const aspectRatio = input.settings.aspectRatio ?? input.studio.defaultSettings.aspectRatio;

  const result = await input.provider.generateText({
    systemInstruction:
      "You are a storyboard director. Break the script into sequential scenes (sceneNumber 1..N) whose durations sum to targetDurationSeconds. Each scene prompt must be self-contained and consistent. Respond ONLY with valid JSON.",
    responseMimeType: "application/json",
    temperature: 0.4,
    prompt: [
      `Studio: ${input.studio.name}`,
      `Visual identity: ${input.studio.productionGuidelines.visualIdentity}`,
      `Camera style: ${input.studio.productionGuidelines.cameraStyle}`,
      `Aspect ratio: ${aspectRatio}`,
      `Target total duration: ${targetDuration} seconds`,
      `Production plan: ${JSON.stringify(input.plan)}`,
      `Script: ${JSON.stringify(input.script)}`,
      input.styleProfile ? `Reference style: ${JSON.stringify(input.styleProfile)}` : "",
      "Return JSON with exact keys:",
      `{
  "targetDurationSeconds": ${targetDuration},
  "aspectRatio": "${aspectRatio}",
  "styleSummary": string,
  "scenes": [
    {
      "sceneNumber": number,
      "durationSeconds": number,
      "role": string,
      "visualPrompt": string,
      "cameraDirection": string,
      "continuityNotes": string,
      "narrationSegment": string,
      "transitionToNext": string,
      "assetPrompts": string[]
    }
  ]
}`,
    ]
      .filter(Boolean)
      .join("\n"),
  });

  const parsed = storyboardDocumentSchema.parse(extractJsonFromModelText(result.text));
  const check = validateStoryboardIntegrity(parsed);
  if (!check.valid) {
    throw new Error(`Invalid storyboard integrity: ${check.errors.join(" ")}`);
  }
  return parsed;
}
