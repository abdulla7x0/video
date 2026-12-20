import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

const proxySchema = z.object({
  provider: z.enum(["anthropic", "openai", "gemini", "openrouter", "custom"]),
  model: z.string().trim().min(1).max(160),
  apiKey: z.string().max(400),
  customBaseUrl: z.string().trim().max(300).optional(),
  systemPrompt: z.string().max(16000),
  userPrompt: z.string().max(24000),
  maxTokens: z.number().int().min(10).max(8000).default(2200),
});

function isSafeHttpsEndpoint(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Thin stateless CORS fallback proxy for BYOK requests.
 * - NEVER stores API keys, prompts, or responses.
 * - NEVER logs request bodies or Authorization headers.
 * - Strictly rate-limited and SSRF-protected on custom URLs.
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`ai-proxy:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Proxy rate limit exceeded. Wait a minute." } },
      { status: 429 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Malformed request payload." } },
      { status: 400 },
    );
  }

  const parsed = proxySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid proxy request parameters." } },
      { status: 400 },
    );
  }

  const { provider, model, apiKey, customBaseUrl, systemPrompt, userPrompt, maxTokens } =
    parsed.data;

  let targetUrl = "";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  let body = "";

  if (provider === "anthropic") {
    targetUrl = "https://api.anthropic.com/v1/messages";
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
    body = JSON.stringify({
      model,
      max_tokens: maxTokens,
      stream: true,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    });
  } else if (provider === "gemini") {
    targetUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
    headers["x-goog-api-key"] = apiKey;
    body = JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: { maxOutputTokens: maxTokens },
    });
  } else {
    const defaultUrl =
      provider === "openrouter"
        ? "https://openrouter.ai/api/v1"
        : "https://api.openai.com/v1";
    const base = (provider === "custom" ? customBaseUrl ?? "" : defaultUrl).replace(/\/+$/, "");
    if (!isSafeHttpsEndpoint(base)) {
      return NextResponse.json(
        {
          error: {
            code: "UNSAFE_ENDPOINT",
            message: "Custom proxy endpoint must be a public HTTPS URL.",
          },
        },
        { status: 400 },
      );
    }
    targetUrl = `${base}/chat/completions`;
    if (apiKey.trim()) headers["Authorization"] = `Bearer ${apiKey.trim()}`;
    body = JSON.stringify({
      model,
      stream: true,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: "POST",
      headers,
      body,
    });

    if (!upstream.ok) {
      const msg = await upstream.text().catch(() => "");
      return new NextResponse(msg.slice(0, 500), {
        status: upstream.status,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
      },
    });
  } catch {
    return NextResponse.json(
      { error: { code: "UPSTREAM_ERROR", message: "Could not reach AI provider endpoint." } },
      { status: 502 },
    );
  }
}
