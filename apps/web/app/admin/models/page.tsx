import { getModelRegistry } from "@/lib/ai/providers";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default function AdminModelsPage() {
  const models = getModelRegistry().list();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Models</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Live `ModelCapabilityRegistry` catalog used for pre-job capability checks and cost
          estimates.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Registered video models ({models.length})</CardTitle>
          <CardDescription>Per-second rates are configurable defaults; verify against live provider pricing.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Model ID</th>
                  <th className="py-2.5 pr-4 font-medium">Provider</th>
                  <th className="py-2.5 pr-4 font-medium">Modes</th>
                  <th className="py-2.5 pr-4 font-medium">Ratios</th>
                  <th className="py-2.5 pr-4 font-medium">Resolutions</th>
                  <th className="py-2.5 pr-4 font-medium">Max Sec</th>
                  <th className="py-2.5 text-right font-medium">Est. $/s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {models.map((m) => (
                  <tr key={m.modelId}>
                    <td className="py-3 pr-4 font-mono text-[11px] text-foreground">{m.modelId}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{m.provider}</td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-1">
                        {m.textToVideo ? <Badge variant="secondary">T2V</Badge> : null}
                        {m.imageToVideo ? <Badge variant="default">I2V</Badge> : null}
                        {m.videoReferences ? <Badge variant="muted">V2V</Badge> : null}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {m.supportedRatios.join(", ")}
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {m.supportedResolutions.join(", ")}
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{m.maxDurationSeconds}s</td>
                    <td className="py-3 text-right font-mono text-foreground">
                      ${(m.costPerSecondUsd ?? 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
