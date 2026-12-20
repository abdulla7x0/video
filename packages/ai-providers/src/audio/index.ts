export interface SpeechSynthesisRequest {
  text: string;
  voiceId: string;
  language: string;
}

export interface SpeechSynthesisResult {
  provider: string;
  audioBuffer: Uint8Array;
  mimeType: string;
  durationSeconds?: number;
}

/**
 * Provider-agnostic audio/TTS interface.
 * Concrete ElevenLabs / Google TTS adapters are scheduled for Phase 6.
 */
export interface AudioGenerationProvider {
  readonly providerId: string;
  synthesizeSpeech(request: SpeechSynthesisRequest): Promise<SpeechSynthesisResult>;
}
