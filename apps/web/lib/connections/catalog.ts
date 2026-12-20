export type PlatformConnectionProviderId =
  | "fal"
  | "elevenlabs"
  | "google_tts"
  | "voxcpm"
  | "llm";

export type VoxCpmApiFormat = "standard_json" | "openai_compatible" | "gradio_api";

export interface VoxCpmConnectionPayload {
  endpointUrl: string;
  apiKey?: string;
  apiFormat: VoxCpmApiFormat;
  modelVersion: string;
}

export interface PlatformConnectionGuide {
  id: PlatformConnectionProviderId;
  name: string;
  capabilityLabel: string;
  requiredForLaunch: boolean;
  setupTimeLabel: string;
  keyPlaceholder: string;
  dashboardUrl: string;
  whatItPowers: string;
  costDisclosure: string;
  steps: string[];
  troubleshooting: string[];
}

/**
 * Beginner-friendly provider connection guides for hosted video execution.
 * Honest rule: never advertise any provider as unlimited-free.
 */
export const PLATFORM_CONNECTION_GUIDES: readonly PlatformConnectionGuide[] = [
  {
    id: "fal",
    name: "fal.ai",
    capabilityLabel: "Images & Video Clips",
    requiredForLaunch: true,
    setupTimeLabel: "~1 min",
    keyPlaceholder: "fal_... or key_id:key_secret",
    dashboardUrl: "https://fal.ai/dashboard/keys",
    whatItPowers: "Generates the visual scenes, stylized illustrations, and video clips inside your project.",
    costDisclosure: "Pay-as-you-go directly to fal.ai. New accounts may need credits added before generating.",
    steps: [
      "Click 'Open fal.ai Keys' below and sign in (GitHub or email works).",
      "Click 'Add Key', give it a name like 'Video Platform', and set permissions.",
      "Copy the full key shown ONCE and paste it right here.",
      "Click 'Save & Test connection' to verify it is active.",
    ],
    troubleshooting: [
      "If you see 'Invalid key', make sure no extra spaces were pasted at the start or end.",
      "If generation fails with billing/credit error, check your balance in fal.ai Billing.",
    ],
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    capabilityLabel: "Voice Narration (TTS)",
    requiredForLaunch: false,
    setupTimeLabel: "~1 min",
    keyPlaceholder: "sk_...",
    dashboardUrl: "https://elevenlabs.io/app/settings/api-keys",
    whatItPowers: "Creates expressive cinematic narration for documentaries, Shorts, and storytelling videos.",
    costDisclosure: "Published usage pricing per 1,000 characters. Paid plans required for higher volume/commercial use.",
    steps: [
      "Click 'Open ElevenLabs Keys' below and sign in to your account.",
      "Go to Settings → API Keys and click 'Create API Key'.",
      "Copy the generated key and paste it into the box here.",
      "Click 'Save & Test connection' — we verify access safely without charging narration credits.",
    ],
    troubleshooting: [
      "Make sure your key has permission to read voices ('voices_read') and generate speech.",
      "If ElevenLabs fails during a video, we stop and ask before switching to another voice.",
    ],
  },
  {
    id: "google_tts",
    name: "Google Cloud TTS",
    capabilityLabel: "Multilingual Narration (TTS)",
    requiredForLaunch: false,
    setupTimeLabel: "~2 min",
    keyPlaceholder: "AIza...",
    dashboardUrl: "https://console.cloud.google.com/apis/library/texttospeech.googleapis.com",
    whatItPowers: "Alternative narration provider with broad language coverage and Neural2/Journey voices.",
    costDisclosure: "Pricing and monthly free allowances depend on voice/model tier. Cloud billing must be enabled.",
    steps: [
      "Open Google Cloud Console and select (or create) a project.",
      "Enable the 'Cloud Text-to-Speech API' and make sure billing is linked.",
      "Go to APIs & Services → Credentials → Create Credentials → API Key.",
      "Paste the API key here (restrict it to Cloud Text-to-Speech API for extra safety).",
    ],
    troubleshooting: [
      "403 error usually means Cloud Text-to-Speech API isn't enabled or billing isn't linked yet.",
      "Restricting the key to Text-to-Speech only keeps your account extra secure.",
    ],
  },
  {
    id: "voxcpm",
    name: "VoxCPM2 (Own Endpoint)",
    capabilityLabel: "Open-Weight 48 kHz TTS / Voice Design",
    requiredForLaunch: false,
    setupTimeLabel: "~5 min",
    keyPlaceholder: "Bearer token (optional if your proxy enforces mTLS)",
    dashboardUrl: "https://github.com/OpenBMB/VoxCPM",
    whatItPowers:
      "Connect your own self-hosted openbmb/VoxCPM2 GPU endpoint (Apache-2.0, 30 languages incl. English, Arabic, and Hindi, voice design, and authorized voice cloning).",
    costDisclosure:
      "Apache-2.0 weights are free to self-host, but GPU inference still costs money. You pay your own GPU host directly — the platform charges $0 for external VoxCPM inference. Platform-hosted VoxCPM2 uses metered platform credits (not unlimited-free).",
    steps: [
      "Deploy openbmb/VoxCPM2 on a compatible GPU server (Python 3.10–3.12, PyTorch 2.5+, CUDA 12+) — never inside a web server.",
      "Expose it behind HTTPS with authentication (do not leave GPU inference endpoints open publicly).",
      "Choose the matching API format (standard_json, openai_compatible, or gradio_api) and enter your HTTPS base URL.",
      "Paste your bearer token (if enabled) and click 'Save & Test' to verify the endpoint before generating scenes.",
    ],
    troubleshooting: [
      "Only public https:// URLs are allowed for user-owned endpoints (private/loopback/metadata IPs are blocked).",
      "If using openai_compatible format, note that voice design and reference-audio cloning are disabled unless supported by standard_json.",
      "For voice cloning, you must explicitly confirm ownership or authorization for every reference recording.",
    ],
  },
  {
    id: "llm",
    name: "Gemini (Scripting LLM)",
    capabilityLabel: "Research, Scripts & Storyboards",
    requiredForLaunch: true,
    setupTimeLabel: "~30 sec",
    keyPlaceholder: "AIza...",
    dashboardUrl: "https://aistudio.google.com/apikey",
    whatItPowers: "Writes the research outline, narration script, and structured scene-by-scene storyboard.",
    costDisclosure: "Google AI Studio offers limited free-tier access; higher quotas or paid models bill your Google account.",
    steps: [
      "Click 'Open Google AI Studio' below and sign in with Google.",
      "Click 'Get API key' → 'Create API key'.",
      "Copy the key starting with 'AIza...' and paste it here.",
      "Click 'Save & Test connection' to confirm it works.",
    ],
    troubleshooting: [
      "Rate-limit errors happen on busy free-tier minutes — wait 30 seconds and retry.",
      "Never share your API key in screenshots, chats, or public repositories.",
    ],
  },
] as const;

export function getConnectionGuide(id: PlatformConnectionProviderId): PlatformConnectionGuide | undefined {
  return PLATFORM_CONNECTION_GUIDES.find((g) => g.id === id);
}

export function getEncryptionMasterKey(): string | null {
  return (
    process.env.CREDENTIAL_ENCRYPTION_KEY?.trim() ||
    process.env.APP_ENCRYPTION_KEY?.trim() ||
    null
  );
}

export function redactPotentialKey(message: string, rawKey: string): string {
  if (!rawKey.trim()) return message;
  return message.split(rawKey.trim()).join("[REDACTED]");
}

/**
 * Validates a user-owned remote VoxCPM2 endpoint URL against SSRF risks.
 */
export function validateSafeRemoteHttpsUrl(
  rawUrl: string,
): { ok: true; origin: string; normalizedUrl: string } | { ok: false; message: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, message: "Enter a valid HTTPS VoxCPM2 endpoint URL." };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, message: "User-owned VoxCPM2 endpoints must use https://." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, message: "Do not embed usernames or passwords inside the URL." };
  }
  const host = parsed.hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "169.254.169.254" ||
    host.startsWith("169.254.") ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host.startsWith("fc") ||
    host.startsWith("fd") ||
    host.startsWith("fe80:")
  ) {
    return { ok: false, message: "Private, loopback, and metadata IP addresses are blocked." };
  }
  return {
    ok: true,
    origin: parsed.origin,
    normalizedUrl: parsed.toString().replace(/\/+$/, ""),
  };
}

export function maskVoxCpmPreview(endpointOrigin: string, apiKey?: string): string {
  const tokenTail =
    apiKey && apiKey.trim().length >= 4 ? ` ••••${apiKey.trim().slice(-4)}` : " (no token)";
  return `${endpointOrigin}${tokenTail}`;
}
