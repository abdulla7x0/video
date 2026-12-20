import type { StyleProfileAnalysis } from "@ai-video-studio/shared-types";

export interface TextGenerationRequest {
  systemInstruction?: string;
  prompt: string;
  model?: string;
  jsonSchema?: Record<string, unknown>;
}

export interface TextGenerationResult {
  text: string;
  provider: string;
  model: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
}

/**
 * Provider-agnostic text and multimodal intelligence interface.
 * Concrete Gemini implementation is scheduled for Phase 5.
 */
export interface TextIntelligenceProvider {
  readonly providerId: string;
  generateText(request: TextGenerationRequest): Promise<TextGenerationResult>;
  analyzeReferenceMedia(input: {
    mediaKeys: string[];
    mimeTypes: string[];
    prompt?: string;
  }): Promise<StyleProfileAnalysis>;
}
