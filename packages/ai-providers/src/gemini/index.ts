import type { StyleProfileAnalysis } from "@ai-video-studio/shared-types";

export interface InlineMediaPart {
  mimeType: string;
  base64Data: string;
}

export interface TextGenerationRequest {
  systemInstruction?: string;
  prompt: string;
  model?: string;
  responseMimeType?: "text/plain" | "application/json";
  inlineMedia?: InlineMediaPart[];
  temperature?: number;
  timeoutMs?: number;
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
 */
export interface TextIntelligenceProvider {
  readonly providerId: string;
  generateText(request: TextGenerationRequest): Promise<TextGenerationResult>;
  analyzeReferenceMedia(input: {
    mediaKeys: string[];
    mimeTypes: string[];
    inlineMedia?: InlineMediaPart[];
    prompt?: string;
  }): Promise<StyleProfileAnalysis>;
}

export * from "./adapter";
