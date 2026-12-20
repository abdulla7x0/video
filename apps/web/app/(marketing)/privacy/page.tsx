import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SITE_CONFIG } from "@/lib/site-config";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-12 sm:px-6 text-sm leading-relaxed text-muted-foreground">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Privacy Policy &amp; BYOK Key Handling</h1>
        <p className="text-xs">Effective: {SITE_CONFIG.legalEffectiveDate}</p>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">1. Your API Keys (Browser-Only Default)</h2>
          <p>
            When you connect an AI provider key in Script Studio, it is encrypted inside your browser using a non-extractable Web Crypto AES-256-GCM key stored in IndexedDB. Requests are sent directly from your browser to your selected provider. By default, your API key never touches {SITE_CONFIG.name}&apos;s servers and is never logged.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">2. Stateless CORS Proxy Fallback</h2>
          <p>
            If a provider blocks direct browser requests due to CORS rules, our thin pass-through proxy forwards your request per call. The proxy keeps zero logs of API keys, prompts, or generated scripts and persists nothing to disk or database.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">3. Optional Cross-Device Sync</h2>
          <p>
            Cross-device sync is OFF by default. If you explicitly opt in, your API key is encrypted with AES-256-GCM using a server-only environment secret and decrypted only in memory when needed. You can wipe your key everywhere at any time via &ldquo;Delete my key&rdquo;.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">4. Account Data &amp; Scripts</h2>
          <p>
            We store account metadata, saved scripts (never API keys unless sync is enabled), download history, and Stripe subscription status. Analytics hooks must never capture keys or prompt contents.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
