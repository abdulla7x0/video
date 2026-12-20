/**
 * Single source of truth for platform branding, pricing, formats, and feature flags.
 * Update `name`, `domain`, and `supportEmail` here to rename the entire platform.
 */
export const SITE_CONFIG = {
  name: "SkillReel",
  shortName: "SkillReel",
  tagline: "Create videos with AI-powered skills",
  description:
    "Choose a specialized video-production skill, enter your idea, connect your AI providers, and generate a finished short-form or long-form MP4.",
  domain: "skillreel.app",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  supportEmail: "hello@skillreel.app",
  twitterHandle: "@skillreel",
  legalEffectiveDate: "December 20, 2026",
  pricing: {
    currency: "USD",
    freeStarterSkillsCount: 4,
    freeSavedScriptsLimit: 10,
    proMonthlyCents: 500,
    proMonthlyLabel: "$5",
    proYearlyCents: 4800,
    proYearlyLabel: "$48",
    proYearlyEffectiveMonthly: "$4",
    refundWindowDays: 7,
    gracePeriodDays: 7,
    creatorRevenueSharePercent: 75,
    platformCommissionPercent: 25,
    creditPolicyNote:
      "Monthly platform credit allowances will be finalized after benchmarking real rendering, storage, and transfer costs.",
  },
  formats: {
    short: {
      label: "Short-form",
      aspectRatio: "9:16",
      durationRange: "15–90 seconds",
      description: "Fast hooks, punchy scenes, and prominent captions for Shorts, TikTok & Reels.",
    },
    long: {
      label: "Long-form",
      aspectRatio: "16:9",
      durationRange: "5–20 minutes",
      description: "Structured chapters, detailed storyboards, scene batching, and rich narration.",
    },
  },
  launchProviders: [
    { id: "fal", label: "fal.ai", role: "Image & Video Generation" },
    { id: "elevenlabs", label: "ElevenLabs", role: "Expressive TTS Narration" },
    { id: "google-tts", label: "Google Cloud TTS", role: "Multilingual TTS Narration" },
    { id: "ffmpeg", label: "FFmpeg Worker", role: "Audio Mix, Subtitles & MP4 Assembly" },
    { id: "r2", label: "Cloudflare R2", role: "Private Assets & Signed Downloads" },
  ],
  features: {
    /** Creator revenue-sharing marketplace stays behind flag for post-MVP. */
    creatorMarketplaceEnabled: false,
    inSitePreviewGeneration: false,
  },
  /** Kept for compatibility with existing download/install routes. */
  agents: [
    { id: "claude-code", label: "Claude Code", installDir: ".claude/skills/" },
    { id: "antigravity", label: "Antigravity", installDir: ".agent/skills/" },
    { id: "cursor", label: "Cursor", installDir: ".cursor/rules/" },
    { id: "codex", label: "Codex", installDir: ".codex/skills/" },
    { id: "generic", label: "Any Agent", installDir: "./skills/" },
  ],
} as const;

export type AgentSlug = (typeof SITE_CONFIG.agents)[number]["id"];
