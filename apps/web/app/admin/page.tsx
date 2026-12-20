import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const ADMIN_METRICS = [
  "Total registered users",
  "Active users",
  "New users / day",
  "Total projects",
  "Videos completed",
  "Failed generations",
  "Credits consumed",
  "Estimated AI costs",
  "Subscription revenue",
  "Refunds",
  "Storage consumption",
  "Provider usage",
] as const;

export default function AdminOverviewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Admin Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Operational visibility across users, jobs, AI providers, credits, revenue, and storage.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_METRICS.map((label) => (
          <Card key={label}>
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-2.5 text-2xl font-semibold text-foreground">—</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Pending Phase 10 metrics API</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Security reminder</CardTitle>
          <CardDescription>
            Never expose provider API keys in editable frontend forms. Secrets must remain
            server-side or in a dedicated secrets manager.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
