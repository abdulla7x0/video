import type { Metadata } from "next";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { ConnectionsManager } from "@/components/connections/connections-manager";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `AI Connections — ${SITE_CONFIG.name}`,
  description:
    "Connect your own fal.ai, ElevenLabs, Google Cloud TTS, and Gemini API keys with step-by-step beginner setup guides.",
};

export default function ConnectionsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-content flex-1 space-y-8 px-4 py-10 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
            AI Connections
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Connect your own AI provider accounts in a couple of minutes—even if you&apos;ve never created an API key before. Every provider below includes a plain-English setup guide.
          </p>
        </div>
        <ConnectionsManager />
      </main>
      <SiteFooter />
    </div>
  );
}
