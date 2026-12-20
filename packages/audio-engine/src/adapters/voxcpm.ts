import type {
  SpeechSynthesisInput,
  SpeechSynthesisResult,
  TTSProvider,
  TtsCapabilities,
  TtsUsageTelemetry,
  TtsVoice,
  VoxCpmApiFormat,
  VoxCpmDeploymentMode,
  VoxCpmReferenceAudio,
} from "../types";

export const VOXCPM_DEFAULT_MODEL = "openbmb/VoxCPM2";
export const VOXCPM_OFFICIAL_REPO = "https://github.com/OpenBMB/VoxCPM";
export const VOXCPM_MODEL_CARD = "https://huggingface.co/openbmb/VoxCPM2";
export const VOXCPM_SAMPLE_RATE_HZ = 48_000;

/**
 * VoxCPM2 officially covers 30 languages (including English, Arabic, and Hindi).
 * Keep ISO codes normalized for matching and automatic provider selection.
 */
export const VOXCPM_SUPPORTED_LANGUAGES = [
  "en",
  "zh",
  "ar",
  "hi",
  "es",
  "fr",
  "de",
  "it",
  "pt",
  "ru",
  "ja",
  "ko",
  "tr",
  "nl",
  "pl",
  "sv",
  "id",
  "vi",
  "th",
  "ms",
  "uk",
  "ro",
  "el",
  "cs",
  "da",
  "fi",
  "no",
  "he",
  "fa",
  "ur",
] as const;

export const VOXCPM_LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  ar: "Arabic",
  hi: "Hindi",
  es: "Spanish",
  fr: "French",
  de: "German",
  zh: "Chinese",
  ja: "Japanese",
  ko: "Korean",
  pt: "Portuguese",
  tr: "Turkish",
  ru: "Russian",
  it: "Italian",
  ur: "Urdu",
  fa: "Persian",
  id: "Indonesian",
};

export interface VoxCpmAdapterConfig {
  deploymentMode: VoxCpmDeploymentMode;
  endpointUrl: string;
  modelVersion?: string;
  apiFormat?: VoxCpmApiFormat;
  /** Optional platform-hosted GPU cost rate used for internal accounting estimates. */
  gpuCostPerSecondUsd?: number;
  /** Estimated platform credits per GPU second (measured after hardware benchmark). */
  platformCreditsPerGpuSecond?: number;
  /** Maximum concurrent requests dispatched to this inference worker. */
  maxConcurrency?: number;
  /** Timeout per synthesis HTTP request in milliseconds. */
  timeoutMs?: number;
  /** Never enable in production for untrusted user-supplied endpoints (SSRF protection). */
  allowPrivateNetwork?: boolean;
  /** Optional custom fetch implementation for unit tests. */
  fetchImpl?: typeof fetch;
}

export interface VoxCpmUsageEstimate {
  deploymentMode: VoxCpmDeploymentMode;
  characters: number;
  estimatedAudioSeconds: number;
  estimatedGpuSeconds: number;
  estimatedComputeCostUsd: number;
  estimatedPlatformCredits: number;
  billedTo: "platform_credits" | "user_owned_host";
  note: string;
}

const DEFAULT_GPU_COST_PER_SEC_USD = 0.0005; // Preliminary placeholder (~$1.80/hr GPU) — benchmark required.
const DEFAULT_CREDITS_PER_GPU_SEC = 0.1; // Preliminary placeholder — benchmark before locking pricing.

function redactSecret(text: string, secret: string): string {
  const clean = secret.trim();
  return clean ? text.split(clean).join("[REDACTED]") : text;
}

function isPrivateOrMetadataHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  if (host === "169.254.169.254" || host.startsWith("169.254.")) return true;
  if (host.startsWith("10.") || host.startsWith("192.168.")) return true;
  const match172 = /^172\.(\d{1,3})\./.exec(host);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  if (host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:")) return true;
  return false;
}

export function normalizeLanguageCode(language?: string): string {
  if (!language) return "en";
  const lower = language.trim().toLowerCase();
  const map: Record<string, string> = {
    english: "en",
    arabic: "ar",
    hindi: "hi",
    spanish: "es",
    french: "fr",
    german: "de",
    chinese: "zh",
    japanese: "ja",
    korean: "ko",
    portuguese: "pt",
    turkish: "tr",
    russian: "ru",
    italian: "it",
    urdu: "ur",
    persian: "fa",
    indonesian: "id",
  };
  if (map[lower]) return map[lower]!;
  const base = lower.split(/[-_]/)[0];
  return base || "en";
}

export function isVoxCpmLanguageSupported(language?: string): boolean {
  const code = normalizeLanguageCode(language);
  return (VOXCPM_SUPPORTED_LANGUAGES as readonly string[]).includes(code);
}

/**
 * Validates a VoxCPM inference endpoint URL before contacting it.
 * Blocks SSRF targets (loopback, RFC1918, cloud metadata) for user-owned remote endpoints.
 */
export function validateVoxCpmEndpointUrl(
  rawUrl: string,
  options: { deploymentMode: VoxCpmDeploymentMode; allowPrivateNetwork?: boolean },
): { ok: true; url: URL } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: "Invalid VoxCPM endpoint URL format." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: "Do not embed credentials inside the VoxCPM endpoint URL." };
  }

  if (options.deploymentMode === "user_owned" && !options.allowPrivateNetwork) {
    if (parsed.protocol !== "https:") {
      return { ok: false, reason: "User-owned VoxCPM endpoints must use https://." };
    }
    if (isPrivateOrMetadataHost(parsed.hostname)) {
      return {
        ok: false,
        reason: "Private, loopback, and metadata IP addresses are blocked for security.",
      };
    }
  } else if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, reason: "VoxCPM endpoint must use http:// or https://." };
  }

  return { ok: true, url: parsed };
}

/**
 * Returns honest capability flags per deployment mode and API contract.
 * Never promise controls that the selected API contract does not pass through.
 */
export function getVoxCpmCapabilities(
  deploymentMode: VoxCpmDeploymentMode = "platform_hosted",
  apiFormat: VoxCpmApiFormat = "standard_json",
): TtsCapabilities {
  if (apiFormat === "openai_compatible") {
    return {
      provider: "voxcpm",
      deploymentMode,
      apiFormat,
      supportsMultilingual: true,
      supportsVoiceDesign: false,
      supportsVoiceCloning: false,
      supportsDeliveryInstruction: true,
      supportsSpeakingRate: true,
      maxSampleRateHz: 24_000,
      notes: [
        "OpenAI-compatible speech endpoints support voice ID, speaking speed, and instructions where implemented, not reference-audio cloning or 48 kHz voice design.",
      ],
    };
  }

  return {
    provider: "voxcpm",
    deploymentMode,
    apiFormat,
    supportsMultilingual: true,
    supportsVoiceDesign: true,
    supportsVoiceCloning: true,
    supportsDeliveryInstruction: true,
    supportsSpeakingRate: true,
    maxSampleRateHz: VOXCPM_SAMPLE_RATE_HZ,
    notes: [
      "Targets openbmb/VoxCPM2 (Apache-2.0): 30 languages incl. English, Arabic, and Hindi.",
      "Supports natural-language voice design and authorized reference-audio cloning (consent required).",
      deploymentMode === "platform_hosted"
        ? "Hosted GPU inference is NOT unlimited-free; compute time maps to platform credits after benchmarking."
        : "User-owned endpoint: you pay your own GPU hosting provider directly.",
    ],
  };
}

/**
 * Validates that voice cloning strictly carries explicit user consent & authorization.
 */
export function assertVoiceCloningAuthorized(ref?: VoxCpmReferenceAudio): void {
  if (!ref) return;
  if (!ref.consentConfirmed) {
    throw new Error(
      "VOICE_CLONING_CONSENT_REQUIRED: Reference audio cloning requires explicit confirmation that you own or are authorized to use the speaker's voice. Unauthorized impersonation is prohibited.",
    );
  }
  if (!ref.audioBase64.trim()) {
    throw new Error("VOICE_CLONING_AUDIO_EMPTY: Reference audio payload cannot be empty.");
  }
}

/**
 * Transparent GPU cost & credit estimator distinguishing platform-hosted vs user-owned inference.
 */
export function estimateVoxCpmUsage(params: {
  characters: number;
  deploymentMode: VoxCpmDeploymentMode;
  gpuCostPerSecondUsd?: number;
  platformCreditsPerGpuSecond?: number;
  realTimeFactor?: number;
}): VoxCpmUsageEstimate {
  const chars = Math.max(0, Math.round(params.characters));
  const estimatedAudioSeconds = Number((chars / 15).toFixed(2)); // ~15 chars/sec narration estimate
  const rtf = params.realTimeFactor ?? 0.35; // Preliminary GPU inference RTF — must be benchmarked.
  const estimatedGpuSeconds = Number((estimatedAudioSeconds * rtf).toFixed(2));

  if (params.deploymentMode === "user_owned") {
    return {
      deploymentMode: "user_owned",
      characters: chars,
      estimatedAudioSeconds,
      estimatedGpuSeconds,
      estimatedComputeCostUsd: 0,
      estimatedPlatformCredits: 0,
      billedTo: "user_owned_host",
      note: "User-owned VoxCPM2 endpoint: you pay your own GPU host directly. No external inference credits charged by platform.",
    };
  }

  const gpuRate = params.gpuCostPerSecondUsd ?? DEFAULT_GPU_COST_PER_SEC_USD;
  const creditRate = params.platformCreditsPerGpuSecond ?? DEFAULT_CREDITS_PER_GPU_SEC;
  return {
    deploymentMode: "platform_hosted",
    characters: chars,
    estimatedAudioSeconds,
    estimatedGpuSeconds,
    estimatedComputeCostUsd: Number((estimatedGpuSeconds * gpuRate).toFixed(5)),
    estimatedPlatformCredits: chars === 0 ? 0 : Math.max(1, Math.ceil(estimatedGpuSeconds * creditRate)),
    billedTo: "platform_credits",
    note: "Preliminary GPU estimate for openbmb/VoxCPM2 on dedicated worker hardware. Benchmark VRAM/RTF/cost before production rollout.",
  };
}

class ConcurrencySemaphore {
  private active = 0;
  private readonly queue: Array<() => void> = [];

  constructor(private readonly limit: number) {}

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.active >= this.limit) {
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }
    this.active += 1;
    try {
      return await task();
    } finally {
      this.active -= 1;
      const next = this.queue.shift();
      if (next) next();
    }
  }
}

export class VoxCpmTtsAdapter implements TTSProvider {
  readonly id = "voxcpm" as const;
  readonly deploymentMode: VoxCpmDeploymentMode;
  readonly endpointUrl: string;
  readonly modelVersion: string;
  readonly apiFormat: VoxCpmApiFormat;
  private readonly gpuCostPerSecondUsd: number;
  private readonly platformCreditsPerGpuSecond: number;
  private readonly timeoutMs: number;
  private readonly allowPrivateNetwork: boolean;
  private readonly fetchImpl: typeof fetch;
  private readonly semaphore: ConcurrencySemaphore;

  constructor(config: VoxCpmAdapterConfig) {
    this.deploymentMode = config.deploymentMode;
    this.endpointUrl = config.endpointUrl.trim().replace(/\/+$/, "");
    this.modelVersion = config.modelVersion?.trim() || VOXCPM_DEFAULT_MODEL;
    this.apiFormat = config.apiFormat ?? "standard_json";
    this.gpuCostPerSecondUsd = config.gpuCostPerSecondUsd ?? DEFAULT_GPU_COST_PER_SEC_USD;
    this.platformCreditsPerGpuSecond =
      config.platformCreditsPerGpuSecond ?? DEFAULT_CREDITS_PER_GPU_SEC;
    this.timeoutMs = config.timeoutMs ?? 120_000;
    this.allowPrivateNetwork = config.allowPrivateNetwork ?? false;
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.semaphore = new ConcurrencySemaphore(Math.max(1, config.maxConcurrency ?? 1));
  }

  getCapabilities(): TtsCapabilities {
    return getVoxCpmCapabilities(this.deploymentMode, this.apiFormat);
  }

  private assertEndpointValid(): URL {
    const check = validateVoxCpmEndpointUrl(this.endpointUrl, {
      deploymentMode: this.deploymentMode,
      allowPrivateNetwork: this.allowPrivateNetwork,
    });
    if (!check.ok) {
      throw new Error(`VOXCPM_ENDPOINT_INVALID: ${check.reason}`);
    }
    return check.url;
  }

  private buildHeaders(apiKey: string): Record<string, string> {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const token = apiKey.trim();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  async validateEndpoint(apiKey: string): Promise<{ ok: boolean; statusText: string; modelVersion?: string }> {
    let base: URL;
    try {
      base = this.assertEndpointValid();
    } catch (err) {
      return { ok: false, statusText: err instanceof Error ? err.message : "Invalid endpoint URL." };
    }

    if (this.deploymentMode === "platform_hosted" && !apiKey.trim()) {
      return { ok: false, statusText: "VOXCPM_AUTH_MISSING: Internal GPU worker auth token is required." };
    }

    const probePath =
      this.apiFormat === "openai_compatible"
        ? "/v1/models"
        : this.apiFormat === "gradio_api"
          ? "/config"
          : "/health";

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(this.timeoutMs, 10_000));
    try {
      const res = await this.fetchImpl(`${base.toString().replace(/\/+$/, "")}${probePath}`, {
        method: "GET",
        headers: this.buildHeaders(apiKey),
        signal: controller.signal,
      });
      if (!res.ok) {
        return {
          ok: false,
          statusText: redactSecret(
            `VoxCPM endpoint check failed (HTTP ${res.status} at ${probePath}).`,
            apiKey,
          ),
        };
      }
      const data = (await res.json().catch(() => null)) as { model?: string; model_version?: string } | null;
      return {
        ok: true,
        statusText: `Connected to VoxCPM (${this.apiFormat}) endpoint.`,
        modelVersion: data?.model_version ?? data?.model ?? this.modelVersion,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not reach VoxCPM endpoint.";
      return { ok: false, statusText: redactSecret(msg, apiKey) };
    } finally {
      clearTimeout(timer);
    }
  }

  async listVoices(_apiKey: string): Promise<TtsVoice[]> {
    // VoxCPM2 supports open-ended voice design descriptions alongside preset anchors.
    const caps = this.getCapabilities();
    const base: TtsVoice[] = [
      { id: "voxcpm-narrator-doc", name: "Documentary Narrator (Preset)", language: "en", provider: this.id },
      { id: "voxcpm-narrator-ar", name: "Arabic Storytelling Narrator (Preset)", language: "ar", provider: this.id },
      { id: "voxcpm-narrator-hi", name: "Hindi Explainer Narrator (Preset)", language: "hi", provider: this.id },
    ];
    if (caps.supportsVoiceDesign) {
      base.push({
        id: "voxcpm-voice-design",
        name: "Custom Voice Design (from description)",
        language: "multilingual",
        provider: this.id,
      });
    }
    return base;
  }

  async generateSpeech(
    apiKey: string,
    input: SpeechSynthesisInput,
  ): Promise<SpeechSynthesisResult> {
    const token = apiKey.trim();
    if (this.deploymentMode === "platform_hosted" && !token) {
      throw new Error(
        "VOXCPM_AUTH_MISSING: Platform-hosted VoxCPM internal inference endpoint requires authentication.",
      );
    }
    if (!input.text.trim()) throw new Error("Speech text cannot be empty.");

    const base = this.assertEndpointValid();
    const langCode = normalizeLanguageCode(input.language);
    if (!isVoxCpmLanguageSupported(langCode)) {
      throw new Error(
        `VOXCPM_LANGUAGE_UNSUPPORTED: Language "${input.language}" is not in the configured VoxCPM2 supported set.`,
      );
    }

    assertVoiceCloningAuthorized(input.referenceAudio);

    const caps = this.getCapabilities();
    if (input.referenceAudio && !caps.supportsVoiceCloning) {
      throw new Error(
        `VOXCPM_CAPABILITY_UNSUPPORTED: API format "${this.apiFormat}" does not support reference-audio voice cloning.`,
      );
    }
    if (input.voiceDescription?.trim() && !caps.supportsVoiceDesign) {
      throw new Error(
        `VOXCPM_CAPABILITY_UNSUPPORTED: API format "${this.apiFormat}" does not support natural-language voice design.`,
      );
    }

    const modelVersion = input.modelVersion?.trim() || this.modelVersion;
    const requestedSampleRate = Math.min(
      input.targetSampleRateHz ?? caps.maxSampleRateHz,
      caps.maxSampleRateHz,
    );

    return this.semaphore.run(async () => {
      const startedAt = Date.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        let targetUrl = "";
        let payload: Record<string, unknown>;

        const originBase = base.toString().replace(/\/+$/, "");
        if (this.apiFormat === "openai_compatible") {
          targetUrl = `${originBase}/v1/audio/speech`;
          payload = {
            model: modelVersion,
            input: input.text,
            voice: input.voiceId,
            speed: input.speakingRate ?? 1.0,
            ...(input.deliveryInstruction ? { instructions: input.deliveryInstruction } : {}),
            response_format: "wav",
          };
        } else if (this.apiFormat === "gradio_api") {
          targetUrl = `${originBase}/api/predict`;
          payload = {
            data: [
              input.text,
              input.voiceDescription ?? "",
              input.referenceAudio?.audioBase64 ?? null,
              langCode,
              input.speakingRate ?? 1.0,
            ],
          };
        } else {
          // Standard internal authenticated VoxCPM2 GPU worker contract
          targetUrl = `${originBase}/v1/tts/synthesize`;
          payload = {
            model_version: modelVersion,
            text: input.text,
            voice_id: input.voiceId,
            language: langCode,
            sample_rate_hz: requestedSampleRate,
            speaking_rate: input.speakingRate ?? 1.0,
            ...(input.voiceDescription?.trim() ? { voice_description: input.voiceDescription.trim() } : {}),
            ...(input.deliveryInstruction?.trim()
              ? { delivery_instruction: input.deliveryInstruction.trim() }
              : {}),
            ...(input.referenceAudio
              ? {
                  reference_audio_base64: input.referenceAudio.audioBase64,
                  reference_audio_mime: input.referenceAudio.mimeType,
                  voice_cloning_consent_confirmed: true,
                  voice_cloning_authorization_statement:
                    input.referenceAudio.authorizationStatement ?? "user-confirmed",
                }
              : {}),
          };
        }

        const res = await this.fetchImpl(targetUrl, {
          method: "POST",
          headers: this.buildHeaders(token),
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          throw new Error(
            redactSecret(
              `VoxCPM (${this.deploymentMode}) failed (HTTP ${res.status}): ${errText.slice(0, 200)}`,
              token,
            ),
          );
        }

        const contentType = res.headers.get("content-type") ?? "audio/wav";
        let audioBytes: Uint8Array;
        let actualSampleRate = requestedSampleRate;
        let reportedGpuSeconds: number | undefined;
        let reportedModel = modelVersion;

        if (contentType.includes("application/json")) {
          const json = (await res.json()) as {
            audio_base64?: string;
            sample_rate_hz?: number;
            gpu_seconds?: number;
            model_version?: string;
          };
          if (!json.audio_base64) {
            throw new Error("VoxCPM JSON response did not include audio_base64.");
          }
          audioBytes = new Uint8Array(Buffer.from(json.audio_base64, "base64"));
          if (json.sample_rate_hz) actualSampleRate = json.sample_rate_hz;
          if (typeof json.gpu_seconds === "number") reportedGpuSeconds = json.gpu_seconds;
          if (json.model_version) reportedModel = json.model_version;
        } else {
          audioBytes = new Uint8Array(await res.arrayBuffer());
          const headerGpu = Number(res.headers.get("x-voxcpm-gpu-seconds"));
          if (Number.isFinite(headerGpu) && headerGpu > 0) reportedGpuSeconds = headerGpu;
          const headerRate = Number(res.headers.get("x-voxcpm-sample-rate"));
          if (Number.isFinite(headerRate) && headerRate > 0) actualSampleRate = headerRate;
        }

        if (audioBytes.byteLength === 0) {
          throw new Error("VoxCPM returned empty audio output.");
        }

        const elapsedSeconds = Number(((Date.now() - startedAt) / 1000).toFixed(3));
        const gpuSeconds = reportedGpuSeconds ?? Math.max(0.01, elapsedSeconds);
        const estimatedComputeCostUsd =
          this.deploymentMode === "platform_hosted"
            ? Number((gpuSeconds * this.gpuCostPerSecondUsd).toFixed(6))
            : 0;
        const platformCreditsEstimate =
          this.deploymentMode === "platform_hosted"
            ? Math.max(1, Math.ceil(gpuSeconds * this.platformCreditsPerGpuSecond))
            : 0;

        const telemetry: TtsUsageTelemetry = {
          gpuSeconds,
          sampleRateHz: actualSampleRate,
          estimatedComputeCostUsd,
          platformCreditsEstimate,
          deploymentMode: this.deploymentMode,
          modelVersion: reportedModel,
        };

        return {
          provider: this.id,
          voiceId: input.voiceId,
          audioBytes,
          mimeType: contentType.includes("mpeg") ? "audio/mpeg" : "audio/wav",
          charactersUsed: input.text.length,
          isMock: false,
          sampleRateHz: actualSampleRate,
          modelVersion: reportedModel,
          telemetry,
        };
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          throw new Error(`VoxCPM synthesis timed out after ${this.timeoutMs}ms.`);
        }
        const msg = err instanceof Error ? err.message : "Unknown VoxCPM synthesis error.";
        throw new Error(redactSecret(msg, token));
      } finally {
        clearTimeout(timer);
      }
    });
  }
}
