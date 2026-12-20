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

export function createFalVideoProvider(): FalVideoProvider {
  const env = getServerEnv();
  if (!env.FAL_KEY) {
    throw new Error("FAL_KEY is not configured.");
  }
  return new FalVideoProvider({ apiKey: env.FAL_KEY, registry: sharedRegistry });
}

export function createFalImageProvider(): FalImageProvider {
  const env = getServerEnv();
  if (!env.FAL_KEY) {
    throw new Error("FAL_KEY is not configured.");
  }
  return new FalImageProvider({ apiKey: env.FAL_KEY });
}

export function createElevenLabsProvider(): ElevenLabsAudioProvider {
  const env = getServerEnv();
  if (!env.ELEVENLABS_API_KEY) {
    throw new Error("ELEVENLABS_API_KEY is not configured.");
  }
  return new ElevenLabsAudioProvider({ apiKey: env.ELEVENLABS_API_KEY });
}
