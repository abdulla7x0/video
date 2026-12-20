import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SITE_CONFIG } from "@/lib/site-config";

export default function RefundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-12 sm:px-6 text-sm text-muted-foreground">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          {SITE_CONFIG.pricing.refundWindowDays}-Day Refund Policy
        </h1>
        <p className="text-xs">Effective: {SITE_CONFIG.legalEffectiveDate}</p>
        <p>
          If {SITE_CONFIG.name} Pro or any one-time skill pack does not meet your expectations, email{" "}
          <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-primary hover:underline">
            {SITE_CONFIG.supportEmail}
          </a>{" "}
          within {SITE_CONFIG.pricing.refundWindowDays} days of purchase for a full refund—no hoops or long forms.
        </p>
        <p>
          Please note that {SITE_CONFIG.name} does not bill for AI token usage inside Script Studio; charges from third-party API providers (Anthropic, OpenAI, Google, OpenRouter) are billed directly by those providers.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
