import type { StyleProfileAnalysis } from "@ai-video-studio/shared-types";
import { ProviderApiError } from "../errors";
import type {
  InlineMediaPart,
  TextGenerationRequest,
  TextGenerationResult,
  TextIntelligenceProvider,
} from "./index";

export interface GeminiProviderConfig {
  apiKey: string;
  defaultModel?: string;
  apiBaseUrl?: string;
}

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    finishReason?: string;
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
  };
  error?: {
    message?: string;
    code?: number;
  };
}

const DEFAULT_GEMINI_MODEL = "gemini-2.5-pro";
const DEFAULT_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

/**
 * Real Google Gemini REST API adapter.
 * Never returns simulated responses; throws ProviderApiError on missing credentials or API failure.
 */
export class GeminiIntelligenceProvider implements TextIntelligenceProvider {
  readonly providerId = "gemini";
  private readonly apiKey: string;
  private readonly defaultModel: string;
  private readonly apiBaseUrl: string;

  constructor(config: GeminiProviderConfig) {
    if (!config.apiKey || !config.apiKey.trim()) {
      throw new ProviderApiError(
        "gemini",
        "GEMINI_API_KEY is required to initialize GeminiIntelligenceProvider.",
        { retryable: false },
      );
    }
    this.apiKey = config.apiKey.trim();
    this.defaultModel = config.defaultModel?.trim() || DEFAULT_GEMINI_MODEL;
    this.apiBaseUrl = (config.apiBaseUrl?.trim() || DEFAULT_API_BASE).replace(/\/$/, "");
  }

  async generateText(request: TextGenerationRequest): Promise<TextGenerationResult> {
    const model = request.model?.trim() || this.defaultModel;
    const url = `${this.apiBaseUrl}/models/${encodeURIComponent(model)}:generateContent`;

    const parts: Array<Record<string, unknown>> = [{ text: request.prompt }];
    if (request.inlineMedia && request.inlineMedia.length > 0) {
      for (const media of request.inlineMedia) {
        parts.push({
          inlineData: {
            mimeType: media.mimeType,
            data: media.base64Data,
          },
        });
      }
    }

    const body: Record<string, unknown> = {
      contents: [{ role: "user", parts }],
      generationConfig: {
        temperature: request.temperature ?? 0.6,
        ...(request.responseMimeType ? { responseMimeType: request.responseMimeType } : {}),
      },
    };

    if (request.systemInstruction) {
      body.systemInstruction = {
        parts: [{ text: request.systemInstruction }],
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), request.timeoutMs ?? 60_000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": this.apiKey,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => ({}))) as GeminiApiResponse;

      if (!response.ok) {
        const retryable = response.status === 429 || response.status >= 500;
        throw new ProviderApiError(
          "gemini",
          payload.error?.message || `Gemini API returned HTTP ${response.status}.`,
          { statusCode: response.status, retryable },
        );
      }

      const text = payload.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("")
        .trim();

      if (!text) {
        throw new ProviderApiError(
          "gemini",
          `Gemini returned an empty response (finishReason: ${payload.candidates?.[0]?.finishReason ?? "unknown"}).`,
          { retryable: true },
        );
      }

      return {
        text,
        provider: this.providerId,
        model,
        usage: {
          inputTokens: payload.usageMetadata?.promptTokenCount,
          outputTokens: payload.usageMetadata?.candidatesTokenCount,
        },
      };
    } catch (error) {
      if (error instanceof ProviderApiError) throw error;
      const isAbort = error instanceof Error && error.name === "AbortError";
      throw new ProviderApiError(
        "gemini",
        isAbort ? "Gemini API request timed out." : `Gemini request failed: ${String(error)}`,
        { retryable: true, cause: error },
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  async analyzeReferenceMedia(input: {
    mediaKeys: string[];
    mimeTypes: string[];
    inlineMedia?: InlineMediaPart[];
    prompt?: string;
  }): Promise<StyleProfileAnalysis> {
    if (!input.inlineMedia || input.inlineMedia.length === 0) {
      throw new ProviderApiError(
        "gemini",
        "Reference analysis requires at least one readable image/frame payload.",
        { retryable: false },
      );
    }

    const result = await this.generateText({
      systemInstruction:
        "You are a film and video style analysis specialist. Return ONLY valid JSON matching the requested schema.",
      responseMimeType: "application/json",
      temperature: 0.2,
      inlineMedia: input.inlineMedia,
      prompt: [
        "Analyze the attached reference media frames and extract a reusable original visual style profile.",
        input.prompt ? `Additional context: ${input.prompt}` : "",
        "Return JSON with exact keys:",
        `{
  "visualStyle": string,
  "cameraLanguage": string[],
  "colorPalette": string[],
  "editing": { "pace": "slow" | "medium" | "fast", "transitions": string },
  "characters": string[],
  "environment": string[],
  "audioStyle": string
}`,
      ]
        .filter(Boolean)
        .join("\n"),
    });

    const cleaned = result.text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    return JSON.parse(cleaned) as StyleProfileAnalysis;
  }
}
