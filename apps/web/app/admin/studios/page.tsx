import { getAllStudios } from "@ai-video-studio/studio-config";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminStudiosPage() {
  const studios = getAllStudios();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Studios</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Shared production engine studio definitions. Enable/disable toggles wire to PostgreSQL in
          Phase 10.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Registered studio configurations ({studios.length})</CardTitle>
          <CardDescription>Loaded directly from `@ai-video-studio/studio-config`.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Order</th>
                  <th className="py-2.5 pr-4 font-medium">Name</th>
                  <th className="py-2.5 pr-4 font-medium">Slug</th>
                  <th className="py-2.5 pr-4 font-medium">Target</th>
                  <th className="py-2.5 pr-4 font-medium">Defaults</th>
                  <th className="py-2.5 font-medium">Operational</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {studios.map((studio) => (
                  <tr key={studio.slug}>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {String(studio.order).padStart(2, "0")}
                    </td>
                    <td className="py-3 pr-4 font-medium text-foreground">{studio.name}</td>
                    <td className="py-3 pr-4 font-mono text-muted-foreground">{studio.slug}</td>
                    <td className="py-3 pr-4">
                      <Badge variant="secondary">{studio.releaseTarget.toUpperCase()}</Badge>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">
                      {studio.defaultSettings.durationSeconds}s ·{" "}
                      {studio.defaultSettings.aspectRatio} · {studio.defaultSettings.resolution}
                    </td>
                    <td className="py-3">
                      <Badge variant={studio.operational ? "success" : "muted"}>
                        {studio.operational ? "Live" : "Disabled"}
                      </Badge>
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
