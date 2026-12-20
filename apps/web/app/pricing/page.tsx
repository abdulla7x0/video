import Link from "next/link";
import { Check, Crown, ShieldCheck, Wallet } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SITE_CONFIG } from "@/lib/site-config";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function PricingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-6">
        <div className="mb-10 text-center">
          <Badge variant="pro" className="mb-4">
            <Crown className="h-3 w-3" /> Transparent pricing
          </Badge>
          <h1 className="font-display text-4xl font-bold text-foreground">
            Free vs. Premium ({SITE_CONFIG.pricing.proMonthlyLabel}/month target)
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Platform subscription &amp; credits pay for skills, orchestration, rendering, and storage. You connect and pay your own AI providers (fal.ai, ElevenLabs, Google Cloud TTS) directly.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Free */}
          <Card>
            <CardContent className="flex h-full flex-col justify-between p-7">
              <div>
                <h2 className="text-xl font-bold text-foreground">Free</h2>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-bold text-foreground">$0</span>
                  <span className="text-xs text-muted-foreground">/month</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Explore the platform with 4 free short-form skills and a starter platform credit allowance.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-foreground">
                  {[
                    "4 free starter skills (Shorts)",
                    "Limited project history",
                    "Starter platform credit allowance",
                    "Bring your own AI provider API keys",
                    "Standard export quality",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/skills?access=free" className={buttonVariants({ variant: "outline", className: "mt-8 w-full" })}>
                Browse free skills
              </Link>
            </CardContent>
          </Card>

          {/* Premium */}
          <Card className="border-pro/50 bg-surface">
            <CardContent className="flex h-full flex-col justify-between p-7">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-foreground">Premium</h2>
                  <Badge variant="pro">Target launch plan</Badge>
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-bold text-foreground">{SITE_CONFIG.pricing.proMonthlyLabel}</span>
                  <span className="text-xs text-muted-foreground">/month (proposed)</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Unlock all published short-form and long-form skills plus extended project history.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-foreground">
                  {[
                    "All published free & premium skills",
                    "Short-form (9:16) & long-form (16:9) profiles",
                    "Extended project history & scene retries",
                    "Monthly platform credit allowance (TBD after benchmarking)",
                    "Optional extra credit packs",
                    "Configurable export quality",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-pro" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/dashboard/billing" className={buttonVariants({ variant: "accent", className: "mt-8 w-full" })}>
                Manage subscription &amp; credits
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Honest disclosures */}
        <div className="mt-8 grid gap-4 md:grid-cols-2 text-xs">
          <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
            <div className="space-y-1">
              <div className="font-semibold text-foreground">Honest credit disclosure</div>
              <p className="text-muted-foreground leading-relaxed">
                {SITE_CONFIG.pricing.creditPolicyNote} We never advertise unlimited video generation.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
            <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="space-y-1">
              <div className="font-semibold text-foreground">Separate external API costs</div>
              <p className="text-muted-foreground leading-relaxed">
                Image, video, and TTS usage (fal.ai, ElevenLabs, Google Cloud TTS) is billed directly to your connected accounts and tracked separately from platform credits.
              </p>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
