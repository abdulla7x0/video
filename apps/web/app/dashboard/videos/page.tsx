import { VideoPlayerShell } from "@/components/video-player/video-player-shell";
import { Card, CardContent } from "@/components/ui/card";
import { IntegrationNotice } from "@/components/ui/integration-notice";

export default function VideosPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">My Videos</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Completed MP4 exports stored privately in Cloudflare R2 with signed download URLs.
        </p>
      </div>

      <IntegrationNotice
        title="Video rendering pending"
        description="FFmpeg export rendering, quality control checks, and R2 signed downloads connect in Phase 8."
        phase="Phase 8"
      />

      <VideoPlayerShell
        title="No rendered videos yet"
        subtitle="Once the rendering worker completes an export, you can preview and download your MP4 files here."
      />

      <Card>
        <CardContent className="p-6 text-xs text-muted-foreground">
          Export history will list resolution, duration, aspect ratio, studio used, and expiration
          status for signed download URLs.
        </CardContent>
      </Card>
    </div>
  );
}
