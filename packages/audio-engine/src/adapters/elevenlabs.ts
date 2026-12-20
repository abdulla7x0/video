import type {
  SpeechSynthesisInput,
  SpeechSynthesisResult,
  TTSProvider,
  TtsVoice,
} from "../types";

function redactKey(text: string, key: string): string {
  return key.trim() ? text.split(key.trim()).join("[REDACTED]") : text;
}

export class ElevenLabsTtsAdapter implements TTSProvider {
  readonly id = "elevenlabs" as const;

  async listVoices(apiKey: string): Promise<TtsVoice[]> {
    const key = apiKey.trim();
    if (!key) throw new Error("ELEVENLABS_KEY_MISSING: ElevenLabs API key is required.");

    const res = await fetch("https://api.elevenlabs.io/v1/voices", {
      headers: { "xi-api-key": key },
    });
    if (!res.ok) {
      throw new Error(
        redactKey(`ElevenLabs listVoices failed (HTTP ${res.status}).`, key),
      );
    }

    const data = (await res.json()) as {
      voices?: Array<{ voice_id: string; name: string; labels?: { language?: string; gender?: string } }>;
    };

    return (data.voices ?? []).map((v) => ({
      id: v.voice_id,
      name: v.name,
      language: v.labels?.language ?? "en",
      gender: v.labels?.gender,
      provider: this.id,
    }));
  }

  async generateSpeech(
    apiKey: string,
    input: SpeechSynthesisInput,
  ): Promise<SpeechSynthesisResult> {
    const key = apiKey.trim();
    if (!key) throw new Error("ELEVENLABS_KEY_MISSING: ElevenLabs API key is required.");
    if (!input.text.trim()) throw new Error("Speech text cannot be empty.");

    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(input.voiceId)}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": key,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: input.text,
          model_id: "eleven_multilingual_v2",
        }),
      },
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(
        redactKey(`ElevenLabs TTS failed (HTTP ${res.status}): ${errText.slice(0, 200)}`, key),
      );
    }

    const buf = new Uint8Array(await res.arrayBuffer());
    return {
      provider: this.id,
      voiceId: input.voiceId,
      audioBytes: buf,
      mimeType: "audio/mpeg",
      charactersUsed: input.text.length,
      isMock: false,
    };
  }
}
