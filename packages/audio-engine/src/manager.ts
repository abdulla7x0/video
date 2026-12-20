import type {
  NarrationSegmentOutput,
  NarrationSegmentPlan,
  TTSProvider,
  TtsProviderId,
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

  /**
   * Synthesizes narration segments strictly using the creator's chosen provider.
   * NEVER silently falls back to another provider if a call fails.
   */
  async synthesizeSegments(params: {
    providerId: TtsProviderId;
    apiKey: string;
    language?: string;
    segments: readonly NarrationSegmentPlan[];
  }): Promise<NarrationSegmentOutput[]> {
    const adapter = this.getProvider(params.providerId);
    const outputs: NarrationSegmentOutput[] = [];

    for (const seg of params.segments) {
      try {
        const res = await adapter.generateSpeech(params.apiKey, {
          text: seg.text,
          voiceId: seg.voiceId,
          language: params.language,
        });
        outputs.push({
          segmentNumber: seg.segmentNumber,
          sceneNumber: seg.sceneNumber,
          provider: res.provider,
          audioBytes: res.audioBytes,
          mimeType: res.mimeType,
          charactersUsed: res.charactersUsed,
          isMock: res.isMock,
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
