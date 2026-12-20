import { Link2 } from "lucide-react";
import { UploadDropzone } from "@/components/upload/upload-dropzone";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";

export default function ReferencesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Reference Library</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload reference media or register supported, permitted video URLs to extract reusable
          visual style profiles.
        </p>
      </div>

      <IntegrationNotice
        title="Storage & URL verification pending"
        description="Direct presigned R2 uploads, file scanning, frame extraction, and SSRF-safe URL checks connect in Phase 4."
        phase="Phase 4"
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Upload reference media</CardTitle>
            <CardDescription>Files upload privately to Cloudflare R2 in Phase 4.</CardDescription>
          </CardHeader>
          <CardContent>
            <UploadDropzone />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Register supported URL</CardTitle>
            <CardDescription>
              Only authorized APIs or permitted public embeds are accepted. No arbitrary scraping or
              downloading from YouTube/TikTok.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ref-url">Reference URL</Label>
              <Input id="ref-url" type="url" placeholder="https://..." disabled />
            </div>
            <Button variant="secondary" disabled>
              <Link2 className="h-4 w-4" />
              Validate URL (Phase 4)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
