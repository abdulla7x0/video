import { GeminiIntelligenceProvider } from "@ai-video-studio/ai-providers";
import { getServerEnv } from "@/lib/env";

export function isGeminiConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.GEMINI_API_KEY);
}

export function createGeminiProvider(override?: {
  apiKey?: string;
  defaultModel?: string;
}): GeminiIntelligenceProvider {
  if (typeof window !== "undefined") {
    throw new Error("createGeminiProvider() must only run on the server.");
  }
  const env = getServerEnv();
  const apiKey = override?.apiKey?.trim() || env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GeminiIntelligenceProvider({
    apiKey,
    defaultModel: override?.defaultModel?.trim() || env.GEMINI_TEXT_MODEL,
  });
}
