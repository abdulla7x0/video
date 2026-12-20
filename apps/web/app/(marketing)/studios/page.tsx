import { getAllStudios } from "@ai-video-studio/studio-config";
import { StudioCard } from "@/components/studio-card";
import { IntegrationNotice } from "@/components/ui/integration-notice";
import { SectionHeading } from "@/components/ui/section-heading";

export default function StudiosPage() {
  const studios = getAllStudios();

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-16 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Seven Specialized Studios"
        title="One shared engine, seven visual identities"
        description="Each studio applies its own creative guidelines, camera language, narration tone, and default output settings on top of the same core production pipeline."
      />

      <IntegrationNotice
        title="Studio rollout status"
        description="Stickman Studio and Documentary Studio target MVP (Release 1). The remaining five target Expansion (Release 2). None are advertised as operational until end-to-end generation passes real integration tests."
        phase="Phases 5–8"
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {studios.map((studio) => (
          <StudioCard key={studio.slug} studio={studio} showDetails />
        ))}
      </div>
    </div>
  );
}
