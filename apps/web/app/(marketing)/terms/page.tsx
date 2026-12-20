import { IntegrationNotice } from "@/components/ui/integration-notice";
import { SectionHeading } from "@/components/ui/section-heading";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-16 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Legal"
        title="Terms of Service (Draft)"
        description="Placeholder legal structure to be reviewed by qualified counsel before public launch."
      />
      <IntegrationNotice
        title="Pre-launch draft"
        description="Final terms covering billing, refunds, copyright, acceptable use, and AI disclosures must be approved before Phase 12 launch."
        phase="Phase 12"
      />
      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">1. Reference Media Rights</h2>
          <p>
            Users may only upload files or submit URLs they have the legal rights and permissions to
            process. Arbitrary downloading of restricted third-party platforms is prohibited.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">2. Credits &amp; Subscriptions</h2>
          <p>
            Credits are estimated and reserved before generation begins. Unused credits from
            permanently failed jobs are refunded to the user&apos;s credit ledger.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">3. Acceptable Use &amp; Consent</h2>
          <p>
            Users must not generate abusive, infringing, or unauthorized likeness/voice content.
            AI-generated media disclosures apply where required by law or platform rules.
          </p>
        </section>
      </div>
    </div>
  );
}
