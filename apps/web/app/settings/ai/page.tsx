import type { Metadata } from "next";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { ConnectAiPanel } from "@/components/byok/connect-ai-panel";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `Connect AI (BYOK) — ${SITE_CONFIG.name}`,
  description:
    "Connect Anthropic, OpenAI, Google Gemini, OpenRouter, or local Ollama/LM Studio with browser-only AES-256-GCM encrypted key storage.",
};

export default function ConnectAiSettingsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Connect AI (BYOK Settings)
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Power {SITE_CONFIG.name} Script Studio with your own API key. By default your key is encrypted locally inside your browser and never touches our servers.
          </p>
        </div>
        <ConnectAiPanel />
      </main>
      <SiteFooter />
    </div>
  );
}
