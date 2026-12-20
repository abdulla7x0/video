import {
  isVoxCpmLanguageSupported,
  normalizeLanguageCode,
} from "./adapters/voxcpm";
import type {
  NarrationSegmentOutput,
  NarrationSegmentPlan,
  TTSProvider,
  TtsProviderId,
  VoiceConfiguration,
} from "./types";

export class ProviderFailureNoFallbackError extends Error {
  readonly provider: TtsProviderId;
  readonly requiresUserPermission: true = true;

  constructor(provider: TtsProviderId, causeMessage: string) {
    super(
      `PROVIDER_FAILURE_NO_FALLBACK: "${provider}" failed (${causeMessage}). Automatic silent switching to another voice/provider is disabled—ask the user for permission before switching.`,
    );
    this.name = "ProviderFailureNoFallbackError";
    this.provider = provider;
  }
}

export interface AutoProviderCriteria {
  language?: string;
  needsVoiceDesign?: boolean;
  needsVoiceCloning?: boolean;
  needsExpressiveNarration?: boolean;
  latencyPreference?: "realtime" | "balanced" | "quality";
  costPreference?: "lowest_cost" | "balanced" | "best_quality";
  availableProviders: readonly TtsProviderId[];
  voxCpmMode?: "platform_hosted" | "user_owned";
}

export interface AutoProviderRecommendation {
  selectedProvider: TtsProviderId;
  reason: string;
  alternatives: TtsProviderId[];
  costMode: "platform_credits" | "user_provider_billing" | "user_owned_host" | "mock_dev";
  note: string;
}

export interface ProviderComparisonEntry {
  id: string;
  providerId: TtsProviderId;
  name: string;
  licenseOrTier: string;
  billingModel: string;
  languages: string;
  sampleRate: string;
  voiceDesign: string;
  voiceCloning: string;
  latencyNote: string;
  statusNote: string;
}

/**
 * Transparent provider comparison matrix for audio settings & docs.
 * Honest policy: never advertise any hosted TTS engine as unlimited-free.
 */
export const PROVIDER_COMPARISON_MATRIX: readonly ProviderComparisonEntry[] = [
  {
    id: "voxcpm_hosted",
    providerId: "voxcpm",
    name: "VoxCPM2 (Platform-hosted)",
    licenseOrTier: "Apache-2.0 weights",
    billingModel: "Platform credits (GPU compute time — not unlimited-free)",
    languages: "30 languages (incl. English, Arabic, Hindi)",
    sampleRate: "48 kHz",
    voiceDesign: "Yes (natural-language description)",
    voiceCloning: "Yes (consent & authorization required)",
    latencyNote: "Depends on GPU queue & hardware (benchmark required)",
    statusNote: "Runs on dedicated GPU worker, never inside Next.js",
  },
  {
    id: "voxcpm_own",
    providerId: "voxcpm",
    name: "VoxCPM2 (Own endpoint)",
    licenseOrTier: "Apache-2.0 weights",
    billingModel: "You pay your own GPU hosting provider directly",
    languages: "30 languages (incl. English, Arabic, Hindi)",
    sampleRate: "Up to 48 kHz (depends on API format)",
    voiceDesign: "Yes (standard_json / gradio_api)",
    voiceCloning: "Yes (consent required; standard_json / gradio_api)",
    latencyNote: "Depends on your GPU hardware & network",
    statusNote: "Requires Python 3.10–3.12, PyTorch 2.5+, CUDA 12+",
  },
  {
    id: "elevenlabs",
    providerId: "elevenlabs",
    name: "ElevenLabs",
    licenseOrTier: "Commercial API",
    billingModel: "Direct per-character billing on your ElevenLabs key",
    languages: "Multilingual (eleven_multilingual_v2)",
    sampleRate: "44.1 kHz MP3",
    voiceDesign: "Limited to ElevenLabs account capabilities",
    voiceCloning: "Managed in your ElevenLabs account",
    latencyNote: "Fast cloud API",
    statusNote: "Baseline commercial benchmark for expressive narration",
  },
  {
    id: "google_tts",
    providerId: "google_tts",
    name: "Google Cloud TTS",
    licenseOrTier: "Commercial API",
    billingModel: "Direct billing on your GCP account (billing enabled)",
    languages: "Broad global coverage (Neural2/Journey)",
    sampleRate: "24–48 kHz",
    voiceDesign: "Preset voices",
    voiceCloning: "Not standard API",
    latencyNote: "Very fast cloud API",
    statusNote: "Low-cost multilingual alternative",
  },
  {
    id: "openai_tts",
    providerId: "openai_tts",
    name: "OpenAI TTS (Planned adapter)",
    licenseOrTier: "Commercial API",
    billingModel: "Direct billing on your OpenAI account",
    languages: "Multilingual",
    sampleRate: "24 kHz",
    voiceDesign: "Preset voices / style instructions",
    voiceCloning: "No",
    latencyNote: "Fast cloud API",
    statusNote: "Optional future adapter (not launch dependency)",
  },
] as const;

/**
 * Explicit automatic provider selection BEFORE synthesis starts.
 * Considers language, voice features, availability, latency, and cost preference.
 * Note: This runs at selection time only — failures NEVER trigger silent switching.
 */
export function selectRecommendedTtsProvider(
  criteria: AutoProviderCriteria,
): AutoProviderRecommendation {
  const available = new Set(criteria.availableProviders);
  const realAvailable = criteria.availableProviders.filter((p) => p !== "mock");
  if (realAvailable.length === 0) {
    if (available.has("mock")) {
      return {
        selectedProvider: "mock",
        reason: "No production TTS providers are configured; dev-only mock selected.",
        alternatives: [],
        costMode: "mock_dev",
        note: "Mock output is NOT real speech and must never be delivered as a production video.",
      };
    }
    throw new Error(
      "NO_TTS_PROVIDER_AVAILABLE: Connect at least one TTS provider (VoxCPM2, ElevenLabs, or Google Cloud TTS) before generating audio.",
    );
  }

  const langCode = normalizeLanguageCode(criteria.language);
  const voxSupportsLang = isVoxCpmLanguageSupported(langCode);

  const scored: Array<{ id: TtsProviderId; score: number; reason: string }> = [];

  for (const id of realAvailable) {
    if (id === "voxcpm") {
      let score = 50;
      const reasons: string[] = [];
      if (voxSupportsLang) {
        score += 15;
        reasons.push(`supports ${langCode}`);
      } else {
        score -= 40;
      }
      if (criteria.needsVoiceDesign) {
        score += 35;
        reasons.push("supports natural-language voice design");
      }
      if (criteria.needsVoiceCloning) {
        score += 35;
        reasons.push("supports authorized reference-audio cloning");
      }
      if (criteria.costPreference === "lowest_cost") {
        score += 25;
        reasons.push(
          criteria.voxCpmMode === "user_owned"
            ? "billed directly to your own GPU host"
            : "open-weight GPU inference strategy (credit-metered)",
        );
      }
      if (criteria.latencyPreference === "realtime") {
        score -= 10;
      }
      scored.push({
        id,
        score,
        reason: reasons.length
          ? `VoxCPM2 selected (${reasons.join(", ")}).`
          : "VoxCPM2 selected as open-weight 48 kHz option.",
      });
    } else if (id === "elevenlabs") {
      let score = 55;
      const reasons: string[] = [];
      if (criteria.needsExpressiveNarration || criteria.costPreference === "best_quality") {
        score += 30;
        reasons.push("strong expressive narration benchmark");
      }
      if (criteria.latencyPreference === "realtime") {
        score += 20;
        reasons.push("low cloud latency");
      }
      if (criteria.needsVoiceDesign) {
        score -= 15;
      }
      if (criteria.costPreference === "lowest_cost") {
        score -= 15;
      }
      scored.push({
        id,
        score,
        reason: reasons.length
          ? `ElevenLabs selected (${reasons.join(", ")}).`
          : "ElevenLabs selected as configured commercial narration provider.",
      });
    } else if (id === "google_tts") {
      let score = 45;
      const reasons: string[] = [];
      if (!voxSupportsLang) {
        score += 30;
        reasons.push("broad global language coverage");
      }
      if (criteria.costPreference === "lowest_cost") {
        score += 20;
        reasons.push("cost-effective cloud TTS");
      }
      if (criteria.latencyPreference === "realtime") {
        score += 20;
        reasons.push("very fast cloud latency");
      }
      if (criteria.needsVoiceDesign || criteria.needsVoiceCloning) {
        score -= 30;
      }
      scored.push({
        id,
        score,
        reason: reasons.length
          ? `Google Cloud TTS selected (${reasons.join(", ")}).`
          : "Google Cloud TTS selected as configured multilingual provider.",
      });
    } else if (id === "openai_tts") {
      scored.push({
        id,
        score: criteria.latencyPreference === "realtime" ? 50 : 35,
        reason: "OpenAI TTS selected as configured alternative.",
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0]!;
  const costMode =
    top.id === "voxcpm"
      ? criteria.voxCpmMode === "user_owned"
        ? "user_owned_host"
        : "platform_credits"
      : "user_provider_billing";

  return {
    selectedProvider: top.id,
    reason: top.reason,
    alternatives: scored.slice(1).map((s) => s.id),
    costMode,
    note: "Selected explicitly before generation. If this provider fails during synthesis, the job pauses and asks permission before switching.",
  };
}

export class MultiProviderAudioManager {
  private readonly adapters = new Map<TtsProviderId, TTSProvider>();

  constructor(providers: readonly TTSProvider[]) {
    for (const p of providers) this.adapters.set(p.id, p);
  }

  getProvider(id: TtsProviderId): TTSProvider {
    const adapter = this.adapters.get(id);
    if (!adapter) {
      throw new Error(`TTS provider "${id}" is not registered in AudioManager.`);
    }
    return adapter;
  }

  listRegisteredProviders(): TtsProviderId[] {
    return Array.from(this.adapters.keys());
  }

  /**
   * Synthesizes narration segments strictly using the creator's chosen provider.
   * Preserves a consistent project-wide voice configuration across every scene,
   * optionally targeting a subset of scenes for single-scene regeneration.
   * NEVER silently falls back to another provider if a call fails.
   */
  async synthesizeSegments(params: {
    providerId: TtsProviderId;
    apiKey: string;
    language?: string;
    projectVoiceConfig?: Partial<VoiceConfiguration>;
    targetSceneNumbers?: readonly number[];
    segments: readonly NarrationSegmentPlan[];
  }): Promise<NarrationSegmentOutput[]> {
    const adapter = this.getProvider(params.providerId);
    const filterScenes =
      params.targetSceneNumbers && params.targetSceneNumbers.length > 0
        ? new Set(params.targetSceneNumbers)
        : null;
    const outputs: NarrationSegmentOutput[] = [];

    for (const seg of params.segments) {
      if (filterScenes && !filterScenes.has(seg.sceneNumber)) {
        continue;
      }

      const voiceId =
        seg.voiceConfig?.voiceId ?? params.projectVoiceConfig?.voiceId ?? seg.voiceId;
      const language =
        seg.voiceConfig?.language ?? params.projectVoiceConfig?.language ?? params.language;
      const speakingRate =
        seg.voiceConfig?.speakingRate ?? params.projectVoiceConfig?.speakingRate;
      const voiceDescription =
        seg.voiceConfig?.voiceDescription ?? params.projectVoiceConfig?.voiceDescription;
      const deliveryInstruction =
        seg.voiceConfig?.deliveryInstruction ?? params.projectVoiceConfig?.deliveryInstruction;
      const modelVersion =
        seg.voiceConfig?.modelVersion ?? params.projectVoiceConfig?.modelVersion;
      const referenceAudio =
        seg.voiceConfig?.referenceAudio ?? params.projectVoiceConfig?.referenceAudio;

      try {
        const res = await adapter.generateSpeech(params.apiKey, {
          text: seg.text,
          voiceId,
          language,
          speakingRate,
          voiceDescription,
          deliveryInstruction,
          modelVersion,
          referenceAudio,
        });
        outputs.push({
          segmentNumber: seg.segmentNumber,
          sceneNumber: seg.sceneNumber,
          provider: res.provider,
          voiceId: res.voiceId,
          audioBytes: res.audioBytes,
          mimeType: res.mimeType,
          charactersUsed: res.charactersUsed,
          isMock: res.isMock,
          sampleRateHz: res.sampleRateHz,
          modelVersion: res.modelVersion,
          telemetry: res.telemetry,
          regenerated: Boolean(filterScenes),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown provider error";
        throw new ProviderFailureNoFallbackError(params.providerId, msg);
      }
    }

    return outputs;
  }
}

export function findMissingNarrationSegments(
  expectedCount: number,
  completedSegmentNumbers: readonly number[],
): number[] {
  const seen = new Set(completedSegmentNumbers);
  const missing: number[] = [];
  for (let i = 1; i <= expectedCount; i++) {
    if (!seen.has(i)) missing.push(i);
  }
  return missing;
}
