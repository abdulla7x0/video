"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, FileText, KeyRound, Library, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { loadBrowserByokMeta } from "@/lib/byok/browser-vault";
import { getByokProvider, type ByokProviderId } from "@/lib/byok/providers";
import { SITE_CONFIG } from "@/lib/site-config";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function UserDashboardPage() {
  const [aiMeta, setAiMeta] = useState<{
    provider: ByokProviderId;
    model: string;
    keyPreview: string;
  } | null>(null);
  const [portalError, setPortalError] = useState<string | null>(null);

  useEffect(() => {
    void loadBrowserByokMeta().then(setAiMeta);
  }, []);

  const openPortal = async () => {
    setPortalError(null);
    const res = await fetch("/api/v1/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "portal" }),
    });
    const data = await res.json().catch(() => null);
    if (data?.url) {
      window.location.href = data.url;
    } else {
      setPortalError(data?.error?.message ?? "Sign in with an active Stripe subscription to open billing portal.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your connected AI key, scripts, saved skills, and {SITE_CONFIG.name} subscription.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/studio" className={buttonVariants({ variant: "accent", size: "sm" })}>
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              Script Studio
            </Link>
            <Link href="/library" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Browse Library
            </Link>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="space-y-2 p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium">AI Key (BYOK)</span>
                <KeyRound className="h-4 w-4 text-primary" />
              </div>
              {aiMeta ? (
                <>
                  <div className="text-sm font-semibold text-foreground">
                    {getByokProvider(aiMeta.provider).shortName}
                  </div>
                  <p className="text-[11px] font-mono text-muted-foreground">{aiMeta.keyPreview || aiMeta.model}</p>
                </>
              ) : (
                <div className="text-sm font-semibold text-amber-400">Not connected</div>
              )}
              <Link href="/settings/ai" className="block pt-1 text-xs font-medium text-primary hover:underline">
                Manage key →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium">My Scripts</span>
                <FileText className="h-4 w-4 text-secondary" />
              </div>
              <div className="text-sm font-semibold text-foreground">Account History</div>
              <p className="text-[11px] text-muted-foreground">Free: up to 10 · Pro: unlimited</p>
              <Link href="/scripts" className="block pt-1 text-xs font-medium text-primary hover:underline">
                Open scripts →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium">Saved &amp; Downloads</span>
                <Library className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="text-sm font-semibold text-foreground">Skill Library</div>
              <p className="text-[11px] text-muted-foreground">4 free starter skills ready now</p>
              <Link href="/library?tier=free" className="block pt-1 text-xs font-medium text-primary hover:underline">
                Download skills →
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 p-5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium">Subscription</span>
                <CreditCard className="h-4 w-4 text-primary" />
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">Manage Billing</Badge>
              </div>
              <button
                type="button"
                onClick={() => void openPortal()}
                className="block pt-1 text-xs font-medium text-primary hover:underline"
              >
                Open Stripe Portal →
              </button>
            </CardContent>
          </Card>
        </div>

        {portalError ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-400">
            {portalError}
          </div>
        ) : null}

        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <CardContent className="space-y-2 p-6">
              <h2 className="text-base font-semibold text-foreground">Creator Tools</h2>
              <p className="text-xs text-muted-foreground">
                Package your own video workflow as a skill ZIP and submit it for review.
              </p>
              <div className="flex gap-3 pt-2">
                <Link href="/submit" className={buttonVariants({ variant: "accent", size: "sm" })}>Submit a Skill</Link>
                <Link href="/creator" className={buttonVariants({ variant: "outline", size: "sm" })}>Creator Dashboard</Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 p-6">
              <h2 className="text-base font-semibold text-foreground">Agent Setup</h2>
              <p className="text-xs text-muted-foreground">
                Step-by-step unzip &amp; setup guides for Claude Code, Antigravity, Cursor, Codex, and generic agents.
              </p>
              <div className="pt-2">
                <Link href="/install" className={buttonVariants({ variant: "outline", size: "sm" })}>Read Install Guides</Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
