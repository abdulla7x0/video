/**
 * Canonical 21-table schema matching
 * supabase/migrations/202612220001_canonical_platform_schema.sql.
 */
export const PLATFORM_TABLES = {
  profiles: "profiles",
  skillCategories: "skill_categories",
  skills: "skills",
  skillVersions: "skill_versions",
  skillMedia: "skill_media",
  skillRequirements: "skill_requirements",
  userSkillFavorites: "user_skill_favorites",
  userProviderConnections: "user_provider_connections",
  userProviderConnectionsSafe: "user_provider_connections_safe",
  projects: "projects",
  projectScenes: "project_scenes",
  generationJobs: "generation_jobs",
  jobSteps: "job_steps",
  assets: "assets",
  audioTracks: "audio_tracks",
  subscriptions: "subscriptions",
  creditWallets: "credit_wallets",
  creditLedger: "credit_ledger",
  providerUsage: "provider_usage",
  payments: "payments",
  webhookEvents: "webhook_events",
  adminAuditLogs: "admin_audit_logs",
} as const;

export const GENERATION_JOB_STATES = [
  "draft",
  "validating",
  "queued",
  "researching",
  "scriptwriting",
  "storyboarding",
  "generating_assets",
  "generating_audio",
  "rendering",
  "quality_check",
  "completed",
  "failed",
  "cancelled",
] as const;

export type GenerationJobState = (typeof GENERATION_JOB_STATES)[number];

export type AudioTrackType = "narration" | "music" | "sfx";
export type ConnectedProviderId =
  | "fal"
  | "elevenlabs"
  | "google_tts"
  | "openai_tts"
  | "voxcpm"
  | "llm";
export type VoxCpmDeploymentMode = "platform_hosted" | "user_owned";
export type VideoFormatProfile = "short_form" | "long_form";

export interface PlatformProviderConnectionSafeRow {
  id: string;
  user_id: string;
  provider: ConnectedProviderId;
  key_preview: string;
  status: "unverified" | "connected" | "invalid" | "revoked";
  capabilities: Record<string, unknown>;
  last_validated_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProviderUsageRow {
  id: string;
  user_id: string;
  project_id: string | null;
  job_id: string | null;
  provider: string;
  model: string | null;
  usage_units: number;
  unit_type: string;
  estimated_cost_usd: number | null;
  actual_cost_usd: number | null;
  created_at: string;
}
