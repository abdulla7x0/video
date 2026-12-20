import {
  ElevenLabsAudioProvider,
  FalImageProvider,
  FalVideoProvider,
  ModelCapabilityRegistry,
} from "@ai-video-studio/ai-providers";
import { getServerEnv } from "@/lib/env";

const sharedRegistry = new ModelCapabilityRegistry();

export function getModelRegistry(): ModelCapabilityRegistry {
  return sharedRegistry;
}

export function getProviderConfigurationStatus() {
  const env = getServerEnv();
  return {
    gemini: Boolean(env.GEMINI_API_KEY),
    falVideo: Boolean(env.FAL_KEY),
    falImage: Boolean(env.FAL_KEY),
    elevenlabsAudio: Boolean(env.ELEVENLABS_API_KEY),
  };
}

export function createFalVideoProvider(override?: { apiKey?: string }): FalVideoProvider {
  const env = getServerEnv();
  const apiKey = override?.apiKey?.trim() || env.FAL_KEY;
  if (!apiKey) {
    throw new Error("FAL_KEY is not configured.");
  }
  return new FalVideoProvider({ apiKey, registry: sharedRegistry });
}

export function createFalImageProvider(override?: { apiKey?: string }): FalImageProvider {
  const env = getServerEnv();
  const apiKey = override?.apiKey?.trim() || env.FAL_KEY;
  if (!apiKey) {
    throw new Error("FAL_KEY is not configured.");
  }
  return new FalImageProvider({ apiKey });
}

export function createElevenLabsProvider(override?: {
  apiKey?: string;
}): ElevenLabsAudioProvider {
  const env = getServerEnv();
  const apiKey = override?.apiKey?.trim() || env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY is not configured.");
  }
  return new ElevenLabsAudioProvider({ apiKey });
}
