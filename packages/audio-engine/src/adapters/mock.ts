import type {
  SpeechSynthesisInput,
  SpeechSynthesisResult,
  TTSProvider,
  TtsVoice,
} from "../types";

/**
 * Clearly marked development-only mock TTS adapter.
 * NEVER report mock synthesis output as a real production video generation.
 */
export class MockTtsAdapter implements TTSProvider {
  readonly id = "mock" as const;

  async listVoices(): Promise<TtsVoice[]> {
    return [
      { id: "mock-narrator-en", name: "Mock Narrator (Dev Only)", language: "en-US", provider: this.id },
    ];
  }

  async generateSpeech(_apiKey: string, input: SpeechSynthesisInput): Promise<SpeechSynthesisResult> {
    if (!input.text.trim()) throw new Error("Speech text cannot be empty.");
    return {
      provider: this.id,
      voiceId: input.voiceId,
      audioBytes: new Uint8Array(Buffer.from(`MOCK_AUDIO:${input.text}`)),
      mimeType: "audio/x-mock",
      charactersUsed: input.text.length,
      isMock: true,
    };
  }
}
