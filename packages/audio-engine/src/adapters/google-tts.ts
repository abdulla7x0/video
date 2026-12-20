import type {
  SpeechSynthesisInput,
  SpeechSynthesisResult,
  TTSProvider,
  TtsVoice,
} from "../types";

function redactKey(text: string, key: string): string {
  return key.trim() ? text.split(key.trim()).join("[REDACTED]") : text;
}

export class GoogleCloudTtsAdapter implements TTSProvider {
  readonly id = "google_tts" as const;

  async listVoices(apiKey: string): Promise<TtsVoice[]> {
    const key = apiKey.trim();
    if (!key) throw new Error("GOOGLE_TTS_KEY_MISSING: Google Cloud TTS API key is required.");

    const res = await fetch(
      `https://texttospeech.googleapis.com/v1/voices?key=${encodeURIComponent(key)}`,
    );
    if (!res.ok) {
      const hint =
        res.status === 403
          ? " Verify Cloud Text-to-Speech API and billing are enabled."
          : "";
      throw new Error(redactKey(`Google Cloud TTS listVoices failed (HTTP ${res.status}).${hint}`, key));
    }

    const data = (await res.json()) as {
      voices?: Array<{ name: string; languageCodes?: string[]; ssmlGender?: string }>;
    };

    return (data.voices ?? []).map((v) => ({
      id: v.name,
      name: v.name,
      language: v.languageCodes?.[0] ?? "en-US",
      gender: v.ssmlGender,
      provider: this.id,
    }));
  }

  async generateSpeech(
    apiKey: string,
    input: SpeechSynthesisInput,
  ): Promise<SpeechSynthesisResult> {
    const key = apiKey.trim();
    if (!key) throw new Error("GOOGLE_TTS_KEY_MISSING: Google Cloud TTS API key is required.");
    if (!input.text.trim()) throw new Error("Speech text cannot be empty.");

    const languageCode = input.language ?? "en-US";
    const res = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { text: input.text },
          voice: { languageCode, name: input.voiceId },
          audioConfig: {
            audioEncoding: "MP3",
            speakingRate: input.speakingRate ?? 1.0,
          },
        }),
      },
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(
        redactKey(`Google Cloud TTS synthesis failed (HTTP ${res.status}): ${errText.slice(0, 200)}`, key),
      );
    }

    const data = (await res.json()) as { audioContent?: string };
    if (!data.audioContent) {
      throw new Error("Google Cloud TTS returned empty audioContent.");
    }

    const bytes = new Uint8Array(Buffer.from(data.audioContent, "base64"));
    return {
      provider: this.id,
      voiceId: input.voiceId,
      audioBytes: bytes,
      mimeType: "audio/mpeg",
      charactersUsed: input.text.length,
      isMock: false,
    };
  }
}
