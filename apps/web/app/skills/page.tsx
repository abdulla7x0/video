import type { Metadata } from "next";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { LaunchSkillsBrowser } from "@/components/skills/launch-skills-browser";
import { SITE_CONFIG } from "@/lib/site-config";
import type { LaunchAccessLevel, LaunchVideoFormat } from "@/lib/skills/launch-catalog";

export const metadata: Metadata = {
  title: `Explore Skills — ${SITE_CONFIG.name}`,
  description: "Explore short-form (9:16) and long-form (16:9) AI video-production skills.",
};

export default async function ExploreSkillsPage({
  searchParams,
}: {
  searchParams: Promise<{ format?: string; access?: string }>;
}) {
  const sp = await searchParams;
  const initialFormat: "all" | LaunchVideoFormat =
    sp.format === "short_form" || sp.format === "long_form" ? sp.format : "all";
  const initialAccess: "all" | LaunchAccessLevel =
    sp.access === "free" || sp.access === "premium" ? sp.access : "all";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-content flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
            Explore Video Skills
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Each skill is a versioned production recipe that coordinates research, scripting, storyboarding, visuals, narration, music, SFX, and FFmpeg assembly through your connected AI provider accounts.
          </p>
        </div>
        <LaunchSkillsBrowser initialFormat={initialFormat} initialAccess={initialAccess} />
      </main>
      <SiteFooter />
    </div>
  );
}
