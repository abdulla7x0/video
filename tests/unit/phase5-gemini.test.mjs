import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GeminiIntelligenceProvider } from "../../packages/ai-providers/dist/index.js";
import {
  extractJsonFromModelText,
  runCreativeDirectorAgent,
  runReferenceAnalyzerAgent,
  runScriptwriterAgent,
  runStoryboardAgent,
} from "../../packages/ai-orchestrator/dist/index.js";
import { getStudioBySlug } from "../../packages/studio-config/dist/index.js";
import { validateStoryboardIntegrity } from "../../packages/validation/dist/index.js";

function createTestProvider(responses) {
  let idx = 0;
  return {
    providerId: "test-stub",
    async generateText() {
      const next = responses[idx++];
      return { text: JSON.stringify(next), provider: "test-stub", model: "stub" };
    },
    async analyzeReferenceMedia() {
      return responses[idx++];
    },
  };
}

describe("Phase 5 Gemini provider guards", () => {
  it("throws ProviderApiError when GEMINI_API_KEY is missing", () => {
    assert.throws(() => new GeminiIntelligenceProvider({ apiKey: "   " }), /GEMINI_API_KEY/);
  });

  it("extracts JSON wrapped in optional markdown code fences", () => {
    const parsed = extractJsonFromModelText('```json\n{"ok": true, "count": 3}\n```');
    assert.deepEqual(parsed, { ok: true, count: 3 });
  });
});

describe("Phase 5 intelligence agents & Zod validation", () => {
  const studio = getStudioBySlug("documentary");

  it("validates style profile, production plan, script, and storyboard sequentially", async () => {
    const stubStyle = {
      visualStyle: "cinematic 3D documentary",
      cameraLanguage: ["slow tracking shots", "wide establishing shots"],
      colorPalette: ["dark blue", "warm orange"],
      editing: { pace: "medium", transitions: "cinematic cuts" },
      characters: [],
      environment: ["deep space"],
      audioStyle: "dramatic orchestral",
    };

    const stubPlan = {
      studioSlug: "documentary",
      visualApproach: "Moody scientific 3D visualization with warm accretion disk rim lighting.",
      narrativeArc: "Hook with event horizon mystery, explain physics, conclude with relativity.",
      hookStrategy: "Open directly crossing the photon sphere with an arresting scale contrast.",
      targetSceneCount: 2,
      estimatedDurationSeconds: 16,
      pacingNotes: "Deliberate cuts matching voiceover pauses.",
      continuityRules: ["Maintain dark blue cosmic backdrop", "Warm amber accretion glow"],
    };

    const stubScript = {
      title: "Inside a Black Hole",
      hook: "What happens the instant you cross the point of no return?",
      narrationLanguage: "en",
      estimatedReadSeconds: 16,
      segments: [
        {
          order: 1,
          role: "hook",
          narration: "What happens the instant you cross the event horizon?",
          visualCue: "Wide shot approaching a glowing black hole silhouette.",
        },
        {
          order: 2,
          role: "ending",
          narration: "From outside, time appears to stop forever.",
          visualCue: "Slow pullback as light bends around the horizon.",
        },
      ],
      ending: "Time itself bends at the edge of gravity.",
      researchNotes: ["Gravitational time dilation increases near the Schwarzschild radius."],
    };

    const stubStoryboard = {
      targetDurationSeconds: 16,
      aspectRatio: "16:9",
      styleSummary: "Dark blue cosmos with glowing amber accretion disk.",
      scenes: [
        {
          sceneNumber: 1,
          durationSeconds: 8,
          role: "hook",
          visualPrompt: "Cinematic 3D view of a supermassive black hole bending starlight in deep space.",
          cameraDirection: "Slow forward dolly toward the glowing photon ring.",
          continuityNotes: "Maintain dark blue space ambience.",
          narrationSegment: "What happens the instant you cross the event horizon?",
          transitionToNext: "cross dissolve",
          assetPrompts: ["Black hole event horizon reference frame"],
        },
        {
          sceneNumber: 2,
          durationSeconds: 8,
          role: "ending",
          visualPrompt: "Wide cinematic 3D pullback showing curved light rays around the silent dark sphere.",
          cameraDirection: "Steady pullback fading into deep starfield.",
          continuityNotes: "Match amber accretion glow from scene 1.",
          narrationSegment: "From outside, time appears to stop forever.",
          transitionToNext: "fade out",
          assetPrompts: [],
        },
      ],
    };

    const provider = createTestProvider([stubStyle, stubPlan, stubScript, stubStoryboard]);

    const styleProfile = await runReferenceAnalyzerAgent({
      provider,
      mediaKeys: ["frame-001.jpg"],
      mimeTypes: ["image/jpeg"],
      inlineMedia: [{ mimeType: "image/jpeg", base64Data: "AAAA" }],
    });
    assert.equal(styleProfile.editing.pace, "medium");

    const plan = await runCreativeDirectorAgent({
      provider,
      studio,
      title: "Inside a Black Hole",
      idea: "Explain what happens inside a black hole.",
      styleProfile,
      settings: { durationSeconds: 16, aspectRatio: "16:9" },
    });
    assert.equal(plan.studioSlug, "documentary");

    const script = await runScriptwriterAgent({
      provider,
      studio,
      title: "Inside a Black Hole",
      idea: "Explain what happens inside a black hole.",
      plan,
      styleProfile,
      settings: { durationSeconds: 16, language: "en" },
    });
    assert.equal(script.segments.length, 2);

    const storyboard = await runStoryboardAgent({
      provider,
      studio,
      script,
      plan,
      styleProfile,
      settings: { durationSeconds: 16, aspectRatio: "16:9" },
    });
    assert.equal(storyboard.scenes.length, 2);
  });

  it("rejects non-sequential or duration-mismatched storyboards", () => {
    const bad = validateStoryboardIntegrity({
      targetDurationSeconds: 60,
      aspectRatio: "16:9",
      styleSummary: "Test style",
      scenes: [
        {
          sceneNumber: 2,
          durationSeconds: 10,
          role: "hook",
          visualPrompt: "A detailed cosmic shot with glowing nebulae and dramatic light.",
          cameraDirection: "Slow pan right",
          continuityNotes: "",
          narrationSegment: "",
          transitionToNext: "cut",
          assetPrompts: [],
        },
      ],
    });
    assert.equal(bad.valid, false);
    assert.equal(bad.errors.length, 2);
  });
});
