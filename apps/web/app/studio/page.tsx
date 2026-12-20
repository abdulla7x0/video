import type { Metadata } from "next";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { ScriptStudioWorkspace } from "@/components/studio/script-studio-workspace";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `Script Studio — ${SITE_CONFIG.name}`,
  description:
    "Write scene-by-scene video scripts shaped for any SkillReel style using your own API key (BYOK). Browser-only encrypted storage by default.",
};

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ skill?: string; script?: string }>;
}) {
  const sp = await searchParams;
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <ScriptStudioWorkspace initialSkillSlug={sp.skill} initialScriptId={sp.script} />
      </main>
      <SiteFooter />
    </div>
  );
}
