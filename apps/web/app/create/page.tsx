import type { Metadata } from "next";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { HostedVideoStudio } from "@/components/studio/hosted-video-studio";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `Video Studio — ${SITE_CONFIG.name}`,
  description: "Plan and generate short-form and long-form AI videos using skills and your own connected providers.",
};

export default async function CreateStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ skill?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <HostedVideoStudio initialSkillSlug={sp.skill} />
      </main>
      <SiteFooter />
    </div>
  );
}
