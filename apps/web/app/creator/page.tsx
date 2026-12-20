import Link from "next/link";
import { BarChart3, Lock, Upload } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SITE_CONFIG } from "@/lib/site-config";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function CreatorDashboardPage() {
  const marketplaceOn = SITE_CONFIG.features.creatorMarketplaceEnabled;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Creator Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage submitted skills, review real download metrics, and track future marketplace earnings.
            </p>
          </div>
          <Link href="/submit" className={buttonVariants({ variant: "accent", size: "sm" })}>
            <Upload className="mr-1.5 h-3.5 w-3.5" />
            Submit New Skill
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Published Skills</p><p className="mt-2 text-2xl font-bold text-foreground">—</p><p className="text-[11px] text-muted-foreground">Sign in with Supabase to load real metrics</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Real Downloads</p><p className="mt-2 text-2xl font-bold text-foreground">—</p><p className="text-[11px] text-muted-foreground">Tracked per download event</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Revenue Split (Connect)</p><p className="mt-2 text-2xl font-bold text-foreground">{SITE_CONFIG.pricing.creatorRevenueSharePercent}% / {SITE_CONFIG.pricing.platformCommissionPercent}%</p><p className="text-[11px] text-muted-foreground">Creator keeps {SITE_CONFIG.pricing.creatorRevenueSharePercent}%</p></CardContent></Card>
        </div>

        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" />
                <h2 className="text-base font-semibold text-foreground">Paid Creator Marketplace (Stripe Connect)</h2>
                <Badge variant="outline">{marketplaceOn ? "Enabled" : "Feature Flag Off"}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Schema and payout split columns (`creator_profiles`, `purchases.creator_payout_cents`, `platform_fee_cents`) are ready now behind <code>SITE_CONFIG.features.creatorMarketplaceEnabled</code>.
              </p>
            </div>
            <BarChart3 className="h-8 w-8 text-border" />
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
