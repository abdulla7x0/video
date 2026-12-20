import { ProviderApiError } from "../errors";
import type {
  AudioGenerationProvider,
  SpeechSynthesisRequest,
  SpeechSynthesisResult,
  VoiceOption,
} from "./index";

export interface ElevenLabsConfig {
  apiKey: string;
  apiBaseUrl?: string;
  defaultModelId?: string;
}

interface ElevenLabsVoicesResponse {
  voices?: Array<{
    voice_id?: string;
    name?: string;
    category?: string;
    preview_url?: string;
  }>;
  detail?: { message?: string };
}

const DEFAULT_ELEVENLABS_BASE = "https://api.elevenlabs.io/v1";
const DEFAULT_ELEVENLABS_MODEL = "eleven_multilingual_v2";

/**
 * Real ElevenLabs REST API adapter for TTS narration and voice catalog lookup.
 */
export class ElevenLabsAudioProvider implements AudioGenerationProvider {
  readonly providerId = "elevenlabs";
  private readonly apiKey: string;
  private readonly apiBaseUrl: string;
  private readonly defaultModelId: string;

  constructor(config: ElevenLabsConfig) {
    if (!config.apiKey || !config.apiKey.trim()) {
      throw new ProviderApiError(
        "elevenlabs",
        "ELEVENLABS_API_KEY is required to initialize ElevenLabsAudioProvider.",
        { retryable: false },
      );
    }
    this.apiKey = config.apiKey.trim();
    this.apiBaseUrl = (config.apiBaseUrl?.trim() || DEFAULT_ELEVENLABS_BASE).replace(/\/$/, "");
    this.defaultModelId = config.defaultModelId?.trim() || DEFAULT_ELEVENLABS_MODEL;
  }

  async synthesizeSpeech(request: SpeechSynthesisRequest): Promise<SpeechSynthesisResult> {
    if (!request.text.trim()) {
      throw new ProviderApiError("elevenlabs", "Narration text cannot be empty.", {
        retryable: false,
      });
    }
    if (!request.voiceId.trim()) {
      throw new ProviderApiError("elevenlabs", "voiceId is required.", { retryable: false });
    }

    const url = `${this.apiBaseUrl}/text-to-speech/${encodeURIComponent(request.voiceId)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": this.apiKey,
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: request.text,
          model_id: this.defaultModelId,
          language_code: request.language,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const retryable = response.status === 429 || response.status >= 500;
        const message = await response.text().catch(() => "");
        throw new ProviderApiError(
          "elevenlabs",
          `ElevenLabs TTS failed with HTTP ${response.status}: ${message.slice(0, 200)}`,
          { statusCode: response.status, retryable },
        );
      }

      const arrayBuffer = await response.arrayBuffer();
      return {
        provider: this.providerId,
        audioBuffer: new Uint8Array(arrayBuffer),
        mimeType: response.headers.get("content-type") || "audio/mpeg",
      };
    } catch (error) {
      if (error instanceof ProviderApiError) throw error;
      throw new ProviderApiError("elevenlabs", `TTS request failed: ${String(error)}`, {
        retryable: true,
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  async listVoices(): Promise<VoiceOption[]> {
    const response = await fetch(`${this.apiBaseUrl}/voices`, {
      headers: { "xi-api-key": this.apiKey },
    });

    const body = (await response.json().catch(() => ({}))) as ElevenLabsVoicesResponse;
    if (!response.ok) {
      throw new ProviderApiError(
        "elevenlabs",
        body.detail?.message || `ElevenLabs voices request failed with HTTP ${response.status}.`,
        { statusCode: response.status, retryable: response.status === 429 || response.status >= 500 },
      );
    }

    return (body.voices ?? [])
      .filter((v): v is { voice_id: string; name: string; category?: string; preview_url?: string } =>
        Boolean(v.voice_id && v.name),
      )
      .map((v) => ({
        voiceId: v.voice_id,
        name: v.name,
        category: v.category,
        previewUrl: v.preview_url,
      }));
  }
}
