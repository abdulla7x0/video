export type ByokProviderId = "anthropic" | "openai" | "gemini" | "openrouter" | "custom";

export interface ByokProviderDefinition {
  id: ByokProviderId;
  name: string;
  shortName: string;
  description: string;
  defaultBaseUrl: string;
  keyPlaceholder: string;
  docsUrl: string;
  models: Array<{ id: string; label: string; note?: string }>;
  freeTierNote?: string;
}

export const BYOK_PROVIDERS: readonly ByokProviderDefinition[] = [
  {
    id: "gemini",
    name: "Google Gemini",
    shortName: "Gemini",
    description: "Generous free tier available in Google AI Studio with no credit card required.",
    defaultBaseUrl: "https://generativelanguage.googleapis.com",
    keyPlaceholder: "AIza...",
    docsUrl: "https://aistudio.google.com/apikey",
    freeTierNote: "Free tier available",
    models: [
      { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", note: "Fast & free tier" },
      { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro", note: "Best reasoning" },
      { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
    ],
  },
  {
    id: "anthropic",
    name: "Anthropic (Claude)",
    shortName: "Claude",
    description: "Outstanding narrative pacing, hooks, and structured JSON scene scripts.",
    defaultBaseUrl: "https://api.anthropic.com",
    keyPlaceholder: "sk-ant-...",
    docsUrl: "https://console.anthropic.com/settings/keys",
    models: [
      { id: "claude-sonnet-4-20250514", label: "Claude Sonnet 4", note: "Recommended" },
      { id: "claude-3-7-sonnet-latest", label: "Claude 3.7 Sonnet" },
      { id: "claude-3-5-haiku-latest", label: "Claude 3.5 Haiku", note: "Fast & low cost" },
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    shortName: "OpenAI",
    description: "Fast, reliable structured scripts via GPT-4.1 and GPT-4o models.",
    defaultBaseUrl: "https://api.openai.com/v1",
    keyPlaceholder: "sk-...",
    docsUrl: "https://platform.openai.com/api-keys",
    models: [
      { id: "gpt-4.1-mini", label: "GPT-4.1 mini", note: "Best value" },
      { id: "gpt-4.1", label: "GPT-4.1", note: "High quality" },
      { id: "gpt-4o", label: "GPT-4o" },
      { id: "gpt-4o-mini", label: "GPT-4o mini" },
    ],
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    shortName: "OpenRouter",
    description: "One key to access Claude, GPT, Gemini, DeepSeek, Llama, and free models.",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    keyPlaceholder: "sk-or-v1-...",
    docsUrl: "https://openrouter.ai/keys",
    freeTierNote: "Some :free models",
    models: [
      { id: "anthropic/claude-sonnet-4", label: "Claude Sonnet 4 (OpenRouter)" },
      { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash (OpenRouter)" },
      { id: "openai/gpt-4.1-mini", label: "GPT-4.1 mini (OpenRouter)" },
      { id: "meta-llama/llama-3.3-70b-instruct:free", label: "Llama 3.3 70B (Free)" },
    ],
  },
  {
    id: "custom",
    name: "Custom OpenAI-Compatible",
    shortName: "Custom",
    description: "Connect local Ollama, LM Studio, vLLM, or any OpenAI-compatible base URL.",
    defaultBaseUrl: "http://localhost:11434/v1",
    keyPlaceholder: "Optional for local models",
    docsUrl: "https://ollama.com/",
    freeTierNote: "100% local / free",
    models: [
      { id: "llama3.1", label: "llama3.1 (Ollama)" },
      { id: "qwen2.5:14b", label: "qwen2.5:14b (Ollama)" },
      { id: "mistral", label: "mistral (Ollama)" },
    ],
  },
] as const;

export function getByokProvider(id: ByokProviderId): ByokProviderDefinition {
  return BYOK_PROVIDERS.find((p) => p.id === id) ?? BYOK_PROVIDERS[0]!;
}

export function maskApiKeyPreview(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return "•".repeat(Math.max(4, trimmed.length));
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

/** Rough client-side token estimate (~4 chars/token) so users know what they'll spend. */
export function estimateTokenCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return Math.max(1, Math.ceil(trimmed.length / 4));
}

export function classifyProviderError(status: number, bodyText: string): string {
  const lower = bodyText.toLowerCase();
  if (status === 401 || lower.includes("invalid api key") || lower.includes("api_key_invalid") || lower.includes("incorrect api key")) {
    return "Invalid API key. Double-check the key copied from your provider dashboard.";
  }
  if (status === 402 || lower.includes("insufficient_quota") || lower.includes("billing") || lower.includes("credit")) {
    return "No credit or billing quota remaining on this API key.";
  }
  if (status === 429 || lower.includes("rate limit") || lower.includes("quota exceeded")) {
    return "Rate limited by provider. Wait a moment and try again.";
  }
  if (status === 404 || (lower.includes("model") && lower.includes("not found"))) {
    return "Model not found for this key/provider. Pick another model or check the model ID.";
  }
  if (status === 0) {
    return "Could not reach provider directly (CORS or network issue). Trying stateless proxy fallback if enabled.";
  }
  return `Provider returned HTTP ${status}. Check your key, model ID, and base URL.`;
}
