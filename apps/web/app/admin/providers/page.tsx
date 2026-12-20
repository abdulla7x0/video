import { getModelRegistry, getProviderConfigurationStatus } from "@/lib/ai/providers";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default function AdminProvidersPage() {
  const status = getProviderConfigurationStatus();
  const modelCount = getModelRegistry().list().length;

  const providers = [
    { name: "Google Gemini", role: "Analysis, scripts, storyboards", configured: status.gemini, envKey: "GEMINI_API_KEY" },
    { name: "fal.ai Video Queue", role: "Async video clip generation", configured: status.falVideo, envKey: "FAL_KEY" },
    { name: "fal.ai Image", role: "Reference & scene images", configured: status.falImage, envKey: "FAL_KEY" },
    { name: "ElevenLabs TTS", role: "Narration & voices", configured: status.elevenlabsAudio, envKey: "ELEVENLABS_API_KEY" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">AI Providers</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Server-side provider integration status. Secrets are never displayed or edited in browser
          forms.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Configured providers ({modelCount} registered video models)</CardTitle>
          <CardDescription>Manage secret credentials exclusively via environment variables or a secrets manager.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2.5 pr-4 font-medium">Provider</th>
                  <th className="py-2.5 pr-4 font-medium">Role</th>
                  <th className="py-2.5 pr-4 font-medium">Env Variable</th>
                  <th className="py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {providers.map((p) => (
                  <tr key={p.name}>
                    <td className="py-3 pr-4 font-medium text-foreground">{p.name}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{p.role}</td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-muted-foreground">{p.envKey}</td>
                    <td className="py-3">
                      <Badge variant={p.configured ? "success" : "muted"}>
                        {p.configured ? "Configured" : "Unset"}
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
