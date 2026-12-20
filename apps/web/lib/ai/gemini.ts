import { GeminiIntelligenceProvider } from "@ai-video-studio/ai-providers";
import { getServerEnv } from "@/lib/env";

export function isGeminiConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.GEMINI_API_KEY);
}

export function createGeminiProvider(): GeminiIntelligenceProvider {
  if (typeof window !== "undefined") {
    throw new Error("createGeminiProvider() must only run on the server.");
  }
  const env = getServerEnv();
  if (!env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GeminiIntelligenceProvider({
    apiKey: env.GEMINI_API_KEY,
    defaultModel: env.GEMINI_TEXT_MODEL,
  });
}
