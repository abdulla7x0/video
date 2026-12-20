"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { VideoPlayerShell } from "@/components/video-player/video-player-shell";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { IntegrationNotice } from "@/components/ui/integration-notice";

interface ExportItem {
  id: string;
  project_id: string;
  format: string;
  resolution: string | null;
  duration_seconds: number | null;
  created_at: string;
  signed_download_url: string | null;
}

export default function VideosPage() {
  const [exportsList, setExportsList] = useState<ExportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/v1/exports");
        const data = (await res.json()) as {
          exports?: ExportItem[];
          error?: { message?: string };
        };
        if (!active) return;
        if (!res.ok) {
          setApiNotice(data.error?.message ?? "Exports API unavailable.");
          return;
        }
        setExportsList(data.exports ?? []);
      } catch {
        if (active) setApiNotice("Could not reach /api/v1/exports.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">My Videos</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Completed MP4 exports assembled by the FFmpeg worker and delivered via signed Cloudflare
          R2 URLs.
        </p>
      </div>

      {apiNotice ? (
        <IntegrationNotice title="Exports API notice" description={apiNotice} phase="Phase 8" />
      ) : null}

      {loading ? (
        <Card>
          <CardContent className="py-12 text-center text-xs text-muted-foreground">
            Loading exports...
          </CardContent>
        </Card>
      ) : exportsList.length === 0 ? (
        <VideoPlayerShell
          title="No rendered videos yet"
          subtitle="Once the dedicated FFmpeg worker completes an export, you can preview and download your MP4 files here."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {exportsList.map((exp) => (
            <Card key={exp.id} className="overflow-hidden">
              {exp.signed_download_url ? (
                <video
                  src={exp.signed_download_url}
                  controls
                  preload="metadata"
                  className="aspect-video w-full bg-black"
                />
              ) : (
                <VideoPlayerShell title="Export stored privately" subtitle="Configure R2 to sign playback URLs." />
              )}
              <CardContent className="flex items-center justify-between gap-3 p-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="success">{exp.format.toUpperCase()}</Badge>
                    {exp.resolution ? <Badge variant="muted">{exp.resolution}</Badge> : null}
                    {exp.duration_seconds ? (
                      <span className="text-muted-foreground">
                        {Math.round(exp.duration_seconds)}s
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {new Date(exp.created_at).toLocaleString()}
                  </p>
                </div>
                {exp.signed_download_url ? (
                  <a
                    href={exp.signed_download_url}
                    download
                    className={buttonVariants({ variant: "secondary", size: "sm" })}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
