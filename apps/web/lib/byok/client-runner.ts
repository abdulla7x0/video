"use client";

import { classifyProviderError, getByokProvider, type ByokProviderId } from "./providers";

export interface ByokCompletionRequest {
  provider: ByokProviderId;
  model: string;
  apiKey: string;
  customBaseUrl?: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  signal?: AbortSignal;
  onToken?: (chunk: string, accumulated: string) => void;
}

export interface ByokCompletionResult {
  text: string;
  transport: "direct" | "proxy";
}

function buildDirectRequest(req: ByokCompletionRequest): {
  url: string;
  headers: Record<string, string>;
  body: string;
} {
  const providerDef = getByokProvider(req.provider);
  const maxTokens = req.maxTokens ?? 2200;

  if (req.provider === "anthropic") {
    return {
      url: "https://api.anthropic.com/v1/messages",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": req.apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: req.model,
        max_tokens: maxTokens,
        stream: true,
        system: req.systemPrompt,
        messages: [{ role: "user", content: req.userPrompt }],
      }),
    };
  }

  if (req.provider === "gemini") {
    const modelId = encodeURIComponent(req.model);
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:streamGenerateContent?alt=sse`,
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": req.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: req.userPrompt }] }],
        generationConfig: { maxOutputTokens: maxTokens },
      }),
    };
  }

  // OpenAI, OpenRouter, and Custom OpenAI-compatible endpoints
  const baseUrl = (req.customBaseUrl?.trim() || providerDef.defaultBaseUrl).replace(/\/+$/, "");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (req.apiKey.trim()) {
    headers["Authorization"] = `Bearer ${req.apiKey.trim()}`;
  }
  if (req.provider === "openrouter") {
    headers["HTTP-Referer"] = typeof window !== "undefined" ? window.location.origin : "https://skillreel.app";
    headers["X-Title"] = "SkillReel Script Studio";
  }

  return {
    url: `${baseUrl}/chat/completions`,
    headers,
    body: JSON.stringify({
      model: req.model,
      stream: true,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: req.systemPrompt },
        { role: "user", content: req.userPrompt },
      ],
    }),
  };
}

function extractSseDelta(provider: ByokProviderId, dataLine: string): string {
  if (!dataLine || dataLine === "[DONE]") return "";
  try {
    const json = JSON.parse(dataLine) as Record<string, unknown>;
    if (provider === "anthropic") {
      if (json.type === "content_block_delta") {
        const delta = json.delta as { text?: string } | undefined;
        return delta?.text ?? "";
      }
      return "";
    }
    if (provider === "gemini") {
      const candidates = json.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined;
      return candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    }
    const choices = json.choices as Array<{ delta?: { content?: string }; message?: { content?: string } }> | undefined;
    return choices?.[0]?.delta?.content ?? choices?.[0]?.message?.content ?? "";
  } catch {
    return "";
  }
}

async function consumeSseStream(
  response: Response,
  provider: ByokProviderId,
  onToken?: (chunk: string, accumulated: string) => void,
): Promise<string> {
  if (!response.body) {
    const raw = await response.text();
    const fallback = extractSseDelta(provider, raw);
    if (fallback) onToken?.(fallback, fallback);
    return fallback;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let accumulated = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      const delta = extractSseDelta(provider, data);
      if (delta) {
        accumulated += delta;
        onToken?.(delta, accumulated);
      }
    }
  }

  return accumulated;
}

/**
 * Streams a completion directly from the user's browser to the provider using their own key.
 * If the browser throws a network/CORS error (and target isn't localhost), falls back cleanly
 * to the thin stateless proxy `/api/v1/ai/proxy` (zero storage, zero logging).
 */
export async function runByokStream(req: ByokCompletionRequest): Promise<ByokCompletionResult> {
  const direct = buildDirectRequest(req);
  const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(direct.url);

  try {
    const response = await fetch(direct.url, {
      method: "POST",
      headers: direct.headers,
      body: direct.body,
      signal: req.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(classifyProviderError(response.status, errText));
    }

    const text = await consumeSseStream(response, req.provider, req.onToken);
    return { text, transport: "direct" };
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;

    // Only attempt stateless proxy on TypeError (CORS/network block) for public HTTPS endpoints.
    const isNetworkOrCors = err instanceof TypeError;
    if (!isNetworkOrCors || isLocalhost) {
      if (isLocalhost && isNetworkOrCors) {
        throw new Error(
          "Could not reach your local endpoint. Confirm Ollama/LM Studio is running and allows browser origins.",
        );
      }
      throw err instanceof Error ? err : new Error("Failed to contact AI provider.");
    }

    const proxyRes = await fetch("/api/v1/ai/proxy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: req.signal,
      body: JSON.stringify({
        provider: req.provider,
        model: req.model,
        apiKey: req.apiKey,
        customBaseUrl: req.customBaseUrl,
        systemPrompt: req.systemPrompt,
        userPrompt: req.userPrompt,
        maxTokens: req.maxTokens ?? 2200,
      }),
    });

    if (!proxyRes.ok) {
      const errText = await proxyRes.text().catch(() => "");
      throw new Error(classifyProviderError(proxyRes.status, errText));
    }

    const text = await consumeSseStream(proxyRes, req.provider, req.onToken);
    return { text, transport: "proxy" };
  }
}

export async function testByokConnection(input: {
  provider: ByokProviderId;
  model: string;
  apiKey: string;
  customBaseUrl?: string;
}): Promise<{ ok: boolean; message: string; transport?: "direct" | "proxy" }> {
  try {
    const res = await runByokStream({
      ...input,
      systemPrompt: "You are a connectivity test. Reply strictly with OK.",
      userPrompt: "Ping",
      maxTokens: 20,
    });
    return {
      ok: true,
      transport: res.transport,
      message: `Connected successfully via ${res.transport === "direct" ? "direct browser call (key never touched our server)" : "stateless CORS proxy (nothing stored or logged)"}.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Connection test failed.",
    };
  }
}
