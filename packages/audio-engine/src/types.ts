export type TtsProviderId = "elevenlabs" | "google_tts" | "mock";
export type AudioTrackType = "narration" | "music" | "sfx";

export interface TtsVoice {
  id: string;
  name: string;
  language: string;
  provider: TtsProviderId;
  gender?: string;
}

export interface SpeechSynthesisInput {
  text: string;
  voiceId: string;
  language?: string;
  speakingRate?: number;
}

export interface SpeechSynthesisResult {
  provider: TtsProviderId;
  voiceId: string;
  audioBytes: Uint8Array;
  mimeType: string;
  charactersUsed: number;
  isMock: boolean;
}

export interface TTSProvider {
  readonly id: TtsProviderId;
  listVoices(apiKey: string): Promise<TtsVoice[]>;
  generateSpeech(apiKey: string, input: SpeechSynthesisInput): Promise<SpeechSynthesisResult>;
}

export interface NarrationSegmentPlan {
  segmentNumber: number;
  sceneNumber: number;
  text: string;
  voiceId: string;
}

export interface NarrationSegmentOutput {
  segmentNumber: number;
  sceneNumber: number;
  provider: TtsProviderId;
  audioBytes: Uint8Array;
  mimeType: string;
  charactersUsed: number;
  isMock: boolean;
}

export interface AudioMixInputs {
  narrationPath: string;
  musicPath?: string;
  sfxPaths?: string[];
  outputPath: string;
  targetLufs?: number;
  musicVolume?: number;
  fadeOutSeconds?: number;
  totalDurationSeconds?: number;
}

export interface AudioQcInput {
  expectedSegments: number;
  completedSegments: number[];
  integratedLufs: number;
  truePeakDbtp: number;
  targetDurationSeconds?: number;
  actualDurationSeconds?: number;
}

export interface AudioQcReport {
  passed: boolean;
  missingSegments: number[];
  issues: string[];
}
