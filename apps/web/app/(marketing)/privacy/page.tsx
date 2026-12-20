import { IntegrationNotice } from "@/components/ui/integration-notice";
import { SectionHeading } from "@/components/ui/section-heading";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-16 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Legal"
        title="Privacy Policy (Draft)"
        description="Placeholder privacy policy outlining intended data protection practices prior to legal review."
      />
      <IntegrationNotice
        title="Pre-launch draft"
        description="Update with finalized processor disclosures, retention timelines, and regional privacy rights before Phase 12 launch."
        phase="Phase 12"
      />
      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">1. Private Media Storage</h2>
          <p>
            Uploaded references and exported videos are stored in private object storage buckets
            and accessed via time-limited signed URLs.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">2. Third-Party AI Processors</h2>
          <p>
            Generation workflows transmit necessary prompts, frames, or text to configured AI
            providers (such as Gemini, fal.ai, and TTS providers) solely to fulfill user requests.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">3. Deletion &amp; Retention</h2>
          <p>
            Users will be able to delete individual reference files, projects, and their full
            account data once account management is wired in Phase 3+.
          </p>
        </section>
      </div>
    </div>
  );
}
