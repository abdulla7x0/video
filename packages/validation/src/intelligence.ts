import { z } from "zod";
import { aspectRatioSchema } from "./generation";

export const styleProfileAnalysisSchema = z.object({
  visualStyle: z.string().trim().min(2).max(200),
  cameraLanguage: z.array(z.string().trim().min(1).max(160)).min(1).max(12),
  colorPalette: z.array(z.string().trim().min(1).max(80)).min(1).max(12),
  editing: z.object({
    pace: z.enum(["slow", "medium", "fast"]),
    transitions: z.string().trim().min(1).max(160),
  }),
  characters: z.array(z.string().trim().min(1).max(200)).max(20),
  environment: z.array(z.string().trim().min(1).max(200)).max(20),
  audioStyle: z.string().trim().min(1).max(200),
});

export type StyleProfileAnalysisInput = z.infer<typeof styleProfileAnalysisSchema>;

export const productionPlanSchema = z.object({
  studioSlug: z.string().trim().min(1),
  visualApproach: z.string().trim().min(10).max(1000),
  narrativeArc: z.string().trim().min(10).max(1000),
  hookStrategy: z.string().trim().min(5).max(500),
  targetSceneCount: z.number().int().min(1).max(60),
  estimatedDurationSeconds: z.number().int().min(5).max(600),
  pacingNotes: z.string().trim().min(5).max(800),
  continuityRules: z.array(z.string().trim().min(2).max(300)).min(1).max(15),
});

export type ProductionPlan = z.infer<typeof productionPlanSchema>;

export const scriptSegmentSchema = z.object({
  order: z.number().int().min(1),
  role: z.enum(["hook", "setup", "explanation", "demonstration", "climax", "ending"]),
  narration: z.string().trim().min(1).max(2000),
  visualCue: z.string().trim().min(1).max(1000),
  onScreenText: z.string().trim().max(160).optional(),
});

export const scriptDocumentSchema = z.object({
  title: z.string().trim().min(3).max(160),
  hook: z.string().trim().min(5).max(500),
  narrationLanguage: z.string().trim().min(2).max(16),
  estimatedReadSeconds: z.number().min(5).max(600),
  segments: z.array(scriptSegmentSchema).min(1).max(60),
  ending: z.string().trim().min(3).max(500),
  researchNotes: z.array(z.string().trim().max(400)).max(20).default([]),
});

export type ScriptDocument = z.infer<typeof scriptDocumentSchema>;

export const storyboardSceneSchema = z.object({
  sceneNumber: z.number().int().min(1),
  durationSeconds: z.number().int().min(2).max(30),
  role: z.string().trim().min(2).max(80),
  visualPrompt: z.string().trim().min(10).max(2000),
  cameraDirection: z.string().trim().min(3).max(500),
  continuityNotes: z.string().trim().max(500).default(""),
  narrationSegment: z.string().trim().max(2000).default(""),
  transitionToNext: z.string().trim().max(120).default("cut"),
  assetPrompts: z.array(z.string().trim().min(3).max(600)).max(6).default([]),
});

export const storyboardDocumentSchema = z.object({
  targetDurationSeconds: z.number().int().min(5).max(600),
  aspectRatio: aspectRatioSchema,
  styleSummary: z.string().trim().min(5).max(800),
  scenes: z.array(storyboardSceneSchema).min(1).max(60),
});

export type StoryboardDocument = z.infer<typeof storyboardDocumentSchema>;

export interface StoryboardValidationResult {
  valid: boolean;
  totalDurationSeconds: number;
  errors: string[];
}

export function validateStoryboardIntegrity(
  storyboard: StoryboardDocument,
  toleranceSeconds = 8,
): StoryboardValidationResult {
  const errors: string[] = [];
  let totalDurationSeconds = 0;

  storyboard.scenes.forEach((scene, index) => {
    const expectedNumber = index + 1;
    if (scene.sceneNumber !== expectedNumber) {
      errors.push(`Expected sceneNumber ${expectedNumber}, got ${scene.sceneNumber}.`);
    }
    totalDurationSeconds += scene.durationSeconds;
  });

  if (Math.abs(totalDurationSeconds - storyboard.targetDurationSeconds) > toleranceSeconds) {
    errors.push(
      `Total scene duration (${totalDurationSeconds}s) differs from target (${storyboard.targetDurationSeconds}s) by more than ${toleranceSeconds}s.`,
    );
  }

  return {
    valid: errors.length === 0,
    totalDurationSeconds,
    errors,
  };
}
