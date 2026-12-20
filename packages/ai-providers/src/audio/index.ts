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

export interface VoiceOption {
  voiceId: string;
  name: string;
  category?: string;
  previewUrl?: string;
}

/**
 * Provider-agnostic audio/TTS interface.
 */
export interface AudioGenerationProvider {
  readonly providerId: string;
  synthesizeSpeech(request: SpeechSynthesisRequest): Promise<SpeechSynthesisResult>;
  listVoices(): Promise<VoiceOption[]>;
}

export * from "./adapter";
