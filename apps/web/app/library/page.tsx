import type { Metadata } from "next";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { LibraryBrowser } from "@/components/skills/library-browser";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `Skill Library — ${SITE_CONFIG.name}`,
  description: "Search and filter Video Style Skills for Claude Code, Antigravity, Cursor, and Codex.",
};

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ tier?: string }>;
}) {
  const sp = await searchParams;
  const initialTier = sp.tier === "free" || sp.tier === "pro" ? sp.tier : "all";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Video Style Skill Library
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Packaged end-to-end production workflows ready to drop into your AI agent. Download the 4 starter skills free, or unlock the full library for {SITE_CONFIG.pricing.proMonthlyLabel}/month.
          </p>
        </div>
        <LibraryBrowser initialTier={initialTier} />
      </main>
      <SiteFooter />
    </div>
  );
}
