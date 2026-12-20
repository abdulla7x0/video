import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SITE_CONFIG } from "@/lib/site-config";

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-12 sm:px-6 text-sm leading-relaxed text-muted-foreground">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Terms of Service</h1>
        <p className="text-xs">Effective: {SITE_CONFIG.legalEffectiveDate}</p>
        <p>
          {SITE_CONFIG.name} provides packaged Video Style Skill documentation/workflows and the BYOK Script Studio interface. Videos are executed on your local machine using your own AI agent and tools.
        </p>
        <p>
          You are responsible for complying with the terms of any third-party AI API provider whose key you supply in Script Studio, as well as verifying you hold rights to any reference footage or assets you process locally.
        </p>
        <p>
          Third-party submitted skill packages are treated as untrusted until reviewed. Always inspect scripts before running them on your computer.
        </p>
        <p>
          Pro subscriptions renew automatically until cancelled through the Stripe Customer Portal and are covered by our {SITE_CONFIG.pricing.refundWindowDays}-day refund policy.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
