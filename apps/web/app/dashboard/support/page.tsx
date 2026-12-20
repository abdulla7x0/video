import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";

export default function SupportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Help &amp; Support
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Submit a support ticket, report a failed generation, or raise a copyright inquiry.
        </p>
      </div>

      <IntegrationNotice
        title="Ticketing backend pending"
        description="Support tickets connect to the `support_tickets` table and admin triage queue in Phases 3 and 10."
        phase="Phase 10"
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-base">Open a support ticket</CardTitle>
          <CardDescription>Include project ID if reporting a generation issue.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ticket-subject">Subject</Label>
            <Input id="ticket-subject" placeholder="Briefly describe the issue" disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ticket-body">Details</Label>
            <Textarea id="ticket-body" placeholder="Provide steps or project details..." disabled />
          </div>
          <Button variant="secondary" disabled>
            Submit ticket (Phase 10)
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
