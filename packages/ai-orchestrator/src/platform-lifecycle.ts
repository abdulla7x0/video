export const PLATFORM_JOB_STATES = [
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

export type PlatformJobState = (typeof PLATFORM_JOB_STATES)[number];

const ALLOWED_TRANSITIONS: Readonly<Record<PlatformJobState, readonly PlatformJobState[]>> = {
  draft: ["validating", "cancelled"],
  validating: ["queued", "failed", "cancelled"],
  queued: ["researching", "scriptwriting", "failed", "cancelled"],
  researching: ["scriptwriting", "failed", "cancelled"],
  scriptwriting: ["storyboarding", "failed", "cancelled"],
  storyboarding: ["generating_assets", "failed", "cancelled"],
  generating_assets: ["generating_audio", "failed", "cancelled"],
  generating_audio: ["rendering", "failed", "cancelled"],
  rendering: ["quality_check", "failed", "cancelled"],
  quality_check: ["completed", "rendering", "failed", "cancelled"],
  completed: [],
  failed: ["queued", "generating_assets", "generating_audio", "rendering", "cancelled"],
  cancelled: [],
};

export function canTransitionPlatformJobState(
  from: PlatformJobState,
  to: PlatformJobState,
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function isTerminalPlatformJobState(state: PlatformJobState): boolean {
  return state === "completed" || state === "cancelled";
}

export interface RecoverableScene {
  sceneNumber: number;
  status: "pending" | "generating" | "ready" | "failed";
  assetId: string | null;
}

/**
 * Reliability rule: a failed generation must NOT destroy completed scenes.
 * Returns only scenes that need generation/retry while leaving `ready` assets intact.
 */
export function selectScenesForRetry(scenes: readonly RecoverableScene[]): RecoverableScene[] {
  return scenes.filter((s) => s.status === "failed" || s.status === "pending" || !s.assetId);
}
