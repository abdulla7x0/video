/**
 * Queue names & payload contracts for the isolated Redis + BullMQ worker.
 * SECURITY RULE: Queue payloads MUST NEVER contain raw user API keys or secrets.
 * The worker fetches and decrypts credentials inside authorized server memory.
 */
export const PLATFORM_QUEUES = {
  videoGeneration: "video-generation",
  sceneRetry: "scene-retry",
  audioSynthesis: "audio-synthesis",
  ffmpegRender: "ffmpeg-render",
  tempCleanup: "temp-cleanup",
} as const;

export interface BaseWorkerJobPayload {
  jobId: string;
  projectId: string;
  userId: string;
  skillVersionId: string;
  idempotencyKey: string;
  attempt: number;
}

export interface VideoGenerationQueuePayload extends BaseWorkerJobPayload {
  format: "short_form" | "long_form";
  durationSeconds: number;
  batchNumbers: number[];
  ttsProvider: "elevenlabs" | "google_tts" | "openai_tts" | "voxcpm";
  voxCpmDeploymentMode?: "platform_hosted" | "user_owned";
  voxCpmModelVersion?: string;
}

export interface SceneRetryQueuePayload extends BaseWorkerJobPayload {
  sceneNumbers: number[];
}

export const FORBIDDEN_QUEUE_SECRET_KEYS = [
  "apiKey",
  "api_key",
  "encrypted_credentials",
  "encryptedCredentials",
  "internalAuthToken",
  "internal_auth_token",
  "endpointAuthToken",
  "secret",
  "token",
  "password",
] as const;

/**
 * Runtime guard ensuring no API key or credential leaks into Redis/BullMQ payloads.
 */
export function assertNoSecretsInQueuePayload(payload: Record<string, unknown>): void {
  for (const key of Object.keys(payload)) {
    if ((FORBIDDEN_QUEUE_SECRET_KEYS as readonly string[]).includes(key)) {
      throw new Error(
        `QUEUE_SECRET_FORBIDDEN: Refusing to enqueue payload containing secret field "${key}".`,
      );
    }
  }
}

export function buildJobIdempotencyKey(projectId: string, skillVersionId: string, nonce: string): string {
  return `job:${projectId}:${skillVersionId}:${nonce}`;
}

export function buildPlatformCreditIdempotencyKey(
  kind: "reserve" | "reconcile" | "refund",
  jobId: string,
): string {
  return `credit:${kind}:${jobId}`;
}
