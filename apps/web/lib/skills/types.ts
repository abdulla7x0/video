export type SkillDifficulty = "beginner" | "intermediate" | "advanced";

export interface SkillStyleAnalysis {
  look: string;
  pacing: string;
  colorPalette: string[];
  typography: string;
  camera: string;
  sound: string;
}

export interface SkillPromptTemplates {
  scriptPrompt: string;
  scenePrompt: string;
  visualPrompt: string;
}

export interface SkillToolSetup {
  name: string;
  required: boolean;
  purpose: string;
  installCommand: string;
  costNote: string;
}

export interface SkillVersionEntry {
  version: string;
  date: string;
  changelog: string;
}

export interface SkillReviewEntry {
  id: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  date: string;
}

export interface SkillDefinition {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  difficulty: SkillDifficulty;
  isPremium: boolean;
  isFeatured: boolean;
  priceCents: number; // for individual paid skills or marketplace future
  packSlug?: string;
  creatorName: string;
  creatorHandle: string;
  tags: string[];
  toolsRequired: string[];
  compatibleAgents: string[];
  hasPaidExternalApis: boolean;
  externalApisNote: string;
  accentColor: string;
  secondaryAccent: string;
  previewAspect: "16:9" | "9:16";
  visualPattern:
    | "stickman"
    | "vox"
    | "pixel"
    | "roblox"
    | "photo3d"
    | "fern"
    | "2d"
    | "analyzer"
    | "storyboard"
    | "captions"
    | "shorts";
  version: string;
  versions: SkillVersionEntry[];
  downloadsCount: number;
  ratingAvg: number;
  ratingCount: number;
  isSeedDemo: boolean;
  // Full package content (real, useful, downloadable as ZIP)
  skillMd: string;
  styleAnalysis: SkillStyleAnalysis;
  promptTemplates: SkillPromptTemplates;
  toolSetup: SkillToolSetup[];
  editingRules: string[];
  assetChecklist: string[];
  qualityChecklist: string[];
  exampleInput: string;
  exampleOutput: string;
  // Used directly by Script Studio
  scriptTemplate: string;
  scriptRules: string;
}

export interface SkillPackDefinition {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  priceCents: number;
  priceLabel: string;
  includedSkillSlugs: string[];
  highlights: string[];
}

export interface ScriptScene {
  id: string;
  sceneNumber: number;
  durationSec: number;
  narration: string;
  onScreenText: string;
  visualDescription: string;
  cameraNotes: string;
  sfxMusic: string;
}

export interface GeneratedScriptDocument {
  id?: string;
  skillSlug: string;
  title: string;
  topic: string;
  targetLength: "30s" | "60s" | "3min" | "8min";
  tone: string;
  language: string;
  audience: string;
  referenceNotes?: string;
  hook: string;
  scenes: ScriptScene[];
  cta: string;
  contentMarkdown: string;
  providerUsed?: string;
  modelUsed?: string;
  estimatedTokens?: number;
  updatedAt?: string;
}
