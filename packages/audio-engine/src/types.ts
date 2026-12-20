export type TtsProviderId = "elevenlabs" | "google_tts" | "openai_tts" | "voxcpm" | "mock";
export type AudioTrackType = "narration" | "music" | "sfx";
export type VoxCpmDeploymentMode = "platform_hosted" | "user_owned";
export type VoxCpmApiFormat = "standard_json" | "openai_compatible" | "gradio_api";

export interface VoxCpmReferenceAudio {
  /** Base64-encoded reference recording (never logged). */
  audioBase64: string;
  mimeType: string;
  /** User must explicitly confirm they own or have authorization to clone this voice. */
  consentConfirmed: boolean;
  /** Short audit label describing authorization source (e.g. "self-recorded"). */
  authorizationStatement?: string;
}

export interface VoiceConfiguration {
  voiceId: string;
  voiceDescription?: string;
  language?: string;
  speakingRate?: number;
  deliveryInstruction?: string;
  modelVersion?: string;
  referenceAudio?: VoxCpmReferenceAudio;
}

export interface TtsCapabilities {
  provider: TtsProviderId;
  deploymentMode?: VoxCpmDeploymentMode;
  apiFormat?: VoxCpmApiFormat;
  supportsMultilingual: boolean;
  supportsVoiceDesign: boolean;
  supportsVoiceCloning: boolean;
  supportsDeliveryInstruction: boolean;
  supportsSpeakingRate: boolean;
  maxSampleRateHz: number;
  notes: string[];
}

export interface TtsUsageTelemetry {
  gpuSeconds?: number;
  sampleRateHz?: number;
  estimatedComputeCostUsd?: number;
  platformCreditsEstimate?: number;
  deploymentMode?: VoxCpmDeploymentMode;
  modelVersion?: string;
}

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
  voiceDescription?: string;
  deliveryInstruction?: string;
  modelVersion?: string;
  referenceAudio?: VoxCpmReferenceAudio;
  targetSampleRateHz?: number;
}

export interface SpeechSynthesisResult {
  provider: TtsProviderId;
  voiceId: string;
  audioBytes: Uint8Array;
  mimeType: string;
  charactersUsed: number;
  isMock: boolean;
  sampleRateHz?: number;
  modelVersion?: string;
  telemetry?: TtsUsageTelemetry;
}

export interface TTSProvider {
  readonly id: TtsProviderId;
  listVoices(apiKey: string): Promise<TtsVoice[]>;
  generateSpeech(apiKey: string, input: SpeechSynthesisInput): Promise<SpeechSynthesisResult>;
  getCapabilities?(): TtsCapabilities;
}

export interface NarrationSegmentPlan {
  segmentNumber: number;
  sceneNumber: number;
  text: string;
  voiceId: string;
  voiceConfig?: Partial<VoiceConfiguration>;
}

export interface NarrationSegmentOutput {
  segmentNumber: number;
  sceneNumber: number;
  provider: TtsProviderId;
  voiceId: string;
  audioBytes: Uint8Array;
  mimeType: string;
  charactersUsed: number;
  isMock: boolean;
  sampleRateHz?: number;
  modelVersion?: string;
  telemetry?: TtsUsageTelemetry;
  regenerated?: boolean;
}

export interface AudioMixInputs {
  narrationPath: string;
  musicPath?: string;
  sfxPaths?: string[];
  outputPath: string;
  targetLufs?: number;
  sampleRateHz?: number;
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
