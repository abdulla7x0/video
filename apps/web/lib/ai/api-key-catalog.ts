export type ApiKeyProviderId = "gemini" | "elevenlabs" | "fal";

export interface ProviderCatalogEntry {
  id: ApiKeyProviderId;
  name: string;
  role: string;
  envVar: string;
  freeTierRank: number;
  freeTierBadge: string;
  freeTierSummary: string;
  creditCardRequired: boolean;
  recommendedModel?: string;
  modelOptions?: Array<{ id: string; label: string; note: string }>;
  placeholder: string;
  signupUrl: string;
  keysUrl: string;
  docsUrl: string;
  steps: string[];
  tips: string[];
}

/**
 * Shared provider catalog ordered from most free to pay-as-you-go.
 * Contains only public metadata — never any secret values.
 */
export const API_KEY_PROVIDERS: readonly ProviderCatalogEntry[] = [
  {
    id: "gemini",
    name: "Google Gemini (AI Studio)",
    role: "Scripts, Storyboards & Style Analysis",
    envVar: "GEMINI_API_KEY",
    freeTierRank: 1,
    freeTierBadge: "MOST FREE · No Card",
    freeTierSummary:
      "Generous free tier with no credit card required. Best for starting immediately with Flash / Flash-Lite models.",
    creditCardRequired: false,
    recommendedModel: "gemini-2.5-flash",
    modelOptions: [
      { id: "gemini-2.5-flash", label: "gemini-2.5-flash", note: "Recommended — fast & free tier friendly" },
      { id: "gemini-2.5-flash-lite", label: "gemini-2.5-flash-lite", note: "Highest free-tier rate limits" },
      { id: "gemini-2.5-pro", label: "gemini-2.5-pro", note: "Best quality (stricter limits / paid)" },
    ],
    placeholder: "AIzaSy...",
    signupUrl: "https://aistudio.google.com/",
    keysUrl: "https://aistudio.google.com/app/apikey",
    docsUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    steps: [
      "Open Google AI Studio and sign in with any Google account.",
      "Click 'Get API key' in the left sidebar, then 'Create API key'.",
      "Copy the key (it usually starts with AIza...) and paste it below.",
      "Select gemini-2.5-flash (or flash-lite) for the best free limits, then click Test Connection.",
    ],
    tips: [
      "No credit card is required to create or use a free-tier key.",
      "Note: Free-tier prompts may be used by Google to improve products outside EEA/UK/Switzerland.",
    ],
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    role: "AI Voice Narration (Text-to-Speech)",
    envVar: "ELEVENLABS_API_KEY",
    freeTierRank: 2,
    freeTierBadge: "FREE TIER · 10k credits/mo",
    freeTierSummary:
      "10,000 free credits every month (~10 min standard speech, or ~20 min on Flash/Turbo). Great for testing voices.",
    creditCardRequired: false,
    placeholder: "sk_...",
    signupUrl: "https://elevenlabs.io/",
    keysUrl: "https://elevenlabs.io/app/settings/api-keys",
    docsUrl: "https://elevenlabs.io/docs/api-reference/authentication",
    steps: [
      "Create a free account on elevenlabs.io (no card required).",
      "Open Settings → API Keys in the ElevenLabs dashboard.",
      "Click 'Create API Key', give it a name (e.g. AI Video Studio), and copy the key.",
      "Paste it below and click Test Connection — we verify it by listing voices (costs 0 credits).",
    ],
    tips: [
      "Free monthly allowance resets each month and does not roll over.",
      "Free-tier audio is for non-commercial use / testing and typically requires attribution.",
    ],
  },
  {
    id: "fal",
    name: "fal.ai",
    role: "Video Clips & Image Scene Generation",
    envVar: "FAL_KEY",
    freeTierRank: 3,
    freeTierBadge: "PAY-AS-YOU-GO · Lowest Cost",
    freeTierSummary:
      "No permanent free API tier. You prepay small credits and only pay per second/image (budget models start around $0.03–$0.05/sec).",
    creditCardRequired: true,
    placeholder: "fal_key_id:fal_key_secret",
    signupUrl: "https://fal.ai/",
    keysUrl: "https://fal.ai/dashboard/keys",
    docsUrl: "https://docs.fal.ai/model-endpoints",
    steps: [
      "Sign up at fal.ai (GitHub or Google sign-in works).",
      "Add a small prepaid balance in Billing (even $5–$10 covers lots of test clips on budget models).",
      "Go to Dashboard → Keys and click 'Add Key'. Copy the full key value immediately.",
      "Paste it below and click Test Connection to verify the key format and endpoint reachability.",
    ],
    tips: [
      "Failed 5xx requests are not billed on fal.ai.",
      "Optional for scripting/storyboards — you only need fal.ai when generating actual video/image clips.",
    ],
  },
] as const;

export const FREE_INFRA_EXTRAS = [
  {
    name: "Supabase",
    role: "Database & User Auth",
    freeLimit: "Free tier: 2 projects, 500 MB DB, 50k MAU",
    url: "https://supabase.com/dashboard",
    envVars: "NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY",
  },
  {
    name: "Cloudflare R2",
    role: "Private Video & Audio Storage",
    freeLimit: "Free tier: 10 GB storage/mo + zero egress fees",
    url: "https://dash.cloudflare.com/",
    envVars: "R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_ENDPOINT",
  },
  {
    name: "Inngest",
    role: "Background Video Pipeline Queue",
    freeLimit: "Free tier: generous monthly event runs for hobby/dev",
    url: "https://app.inngest.com/",
    envVars: "INNGEST_EVENT_KEY, INNGEST_SIGNING_KEY",
  },
] as const;

export function getApiKeyProvider(id: ApiKeyProviderId): ProviderCatalogEntry {
  const found = API_KEY_PROVIDERS.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Unknown API key provider: ${id}`);
  }
  return found;
}
