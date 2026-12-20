"use client";

import { useEffect, useState, type FormEvent } from "react";
import { FileVideo, Link2, Trash2 } from "lucide-react";
import type { ProjectRow, ReferenceAssetRow } from "@ai-video-studio/database";
import { UploadDropzone } from "@/components/upload/upload-dropzone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";

export default function ReferencesPage() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [references, setReferences] = useState<ReferenceAssetRow[]>([]);
  const [projectId, setProjectId] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [refUrl, setRefUrl] = useState("");
  const [r2Configured, setR2Configured] = useState(false);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function refreshReferences() {
    const res = await fetch("/api/v1/references");
    const data = (await res.json()) as {
      references?: ReferenceAssetRow[];
      r2_configured?: boolean;
      error?: { message?: string };
    };
    if (!res.ok) {
      setApiNotice(data.error?.message ?? "References API unavailable.");
      return;
    }
    setReferences(data.references ?? []);
    setR2Configured(Boolean(data.r2_configured));
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [projRes, refRes] = await Promise.all([
          fetch("/api/v1/projects"),
          fetch("/api/v1/references"),
        ]);
        const projData = (await projRes.json()) as {
          projects?: ProjectRow[];
          error?: { message?: string };
        };
        const refData = (await refRes.json()) as {
          references?: ReferenceAssetRow[];
          r2_configured?: boolean;
          error?: { message?: string };
        };
        if (!active) return;
        if (!refRes.ok) {
          setApiNotice(refData.error?.message ?? projData.error?.message ?? "APIs unavailable.");
          return;
        }
        const loadedProjects = projData.projects ?? [];
        setProjects(loadedProjects);
        if (loadedProjects[0]) setProjectId(loadedProjects[0].id);
        setReferences(refData.references ?? []);
        setR2Configured(Boolean(refData.r2_configured));
      } catch {
        if (active) setApiNotice("Could not reach reference APIs.");
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleUpload() {
    if (!projectId || selectedFiles.length === 0 || !rightsConfirmed) {
      setActionMessage("Select a project, choose a file, and confirm processing rights.");
      return;
    }
    setBusy(true);
    setActionMessage(null);
    try {
      for (const file of selectedFiles) {
        const authRes = await fetch("/api/v1/references/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            project_id: projectId,
            filename: file.name,
            mime_type: file.type,
            file_size: file.size,
            rights_confirmed: true,
          }),
        });
        const authData = (await authRes.json()) as {
          reference?: ReferenceAssetRow;
          upload_url?: string;
          error?: { message?: string };
        };
        if (!authRes.ok || !authData.upload_url || !authData.reference) {
          setActionMessage(authData.error?.message ?? `Upload failed for ${file.name}.`);
          return;
        }

        const putRes = await fetch(authData.upload_url, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });
        if (!putRes.ok) {
          setActionMessage(`Direct storage upload failed for ${file.name}.`);
          return;
        }

        const completeRes = await fetch(`/api/v1/references/${authData.reference.id}/complete`, {
          method: "POST",
        });
        const completeData = (await completeRes.json()) as { error?: { message?: string } };
        if (!completeRes.ok) {
          setActionMessage(completeData.error?.message ?? `Verification failed for ${file.name}.`);
          return;
        }
      }
      setActionMessage("Upload verified and saved to Reference Library.");
      setSelectedFiles([]);
      await refreshReferences();
    } finally {
      setBusy(false);
    }
  }

  async function handleUrlSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!projectId || !refUrl.trim() || !rightsConfirmed) {
      setActionMessage("Select a project, enter an HTTPS URL, and confirm rights.");
      return;
    }
    setBusy(true);
    setActionMessage(null);
    try {
      const res = await fetch("/api/v1/references/url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          url: refUrl.trim(),
          rights_confirmed: true,
        }),
      });
      const data = (await res.json()) as {
        policy?: { reason?: string; policyStatus?: string };
        error?: { message?: string };
      };
      if (!res.ok) {
        setActionMessage(data.error?.message ?? "URL rejected.");
        return;
      }
      setActionMessage(data.policy?.reason ?? "URL registered.");
      setRefUrl("");
      await refreshReferences();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/v1/references/${id}`, { method: "DELETE" });
    if (res.ok) {
      setReferences((prev) => prev.filter((item) => item.id !== id));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Reference Library</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Direct private Cloudflare R2 uploads with magic-byte verification, plus SSRF-safe URL
          policy checks.
        </p>
      </div>

      {apiNotice ? (
        <IntegrationNotice title="Reference API notice" description={apiNotice} phase="Phase 4" />
      ) : !r2Configured ? (
        <IntegrationNotice
          title="Cloudflare R2 not configured"
          description="Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_ENDPOINT in .env.local to enable direct file uploads."
          phase="Setup Required"
        />
      ) : null}

      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="ref-project">Target project</Label>
            <select
              id="ref-project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              disabled={projects.length === 0}
              className="flex h-10 w-full rounded-lg border border-border bg-background/80 px-3 text-sm text-foreground"
            >
              {projects.length === 0 ? (
                <option value="">Create a project first</option>
              ) : (
                projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.title}
                  </option>
                ))
              )}
            </select>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground sm:pt-5">
            <input
              type="checkbox"
              checked={rightsConfirmed}
              onChange={(e) => setRightsConfirmed(e.target.checked)}
              className="h-4 w-4 accent-violet-500"
            />
            <span>I confirm I have rights to process this media</span>
          </label>
        </CardContent>
      </Card>

      {actionMessage ? (
        <p className="rounded-xl border border-secondary/30 bg-secondary/10 px-4 py-2.5 text-xs text-secondary">
          {actionMessage}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Upload reference media</CardTitle>
            <CardDescription>
              Direct browser-to-R2 presigned upload, verified with file header inspection.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <UploadDropzone onFilesSelected={setSelectedFiles} />
            <Button
              variant="accent"
              onClick={handleUpload}
              disabled={busy || Boolean(apiNotice) || !r2Configured || selectedFiles.length === 0}
            >
              {busy ? "Uploading & verifying..." : "Upload & verify"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Register supported URL</CardTitle>
            <CardDescription>
              HTTPS only, SSRF-protected. Restricted platforms require uploading a permitted file.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUrlSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="ref-url">Reference URL</Label>
                <Input
                  id="ref-url"
                  type="url"
                  value={refUrl}
                  onChange={(e) => setRefUrl(e.target.value)}
                  placeholder="https://example.com/clip.mp4"
                  disabled={busy || Boolean(apiNotice)}
                />
              </div>
              <Button type="submit" variant="secondary" disabled={busy || Boolean(apiNotice)}>
                <Link2 className="h-4 w-4" />
                Validate &amp; register URL
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Saved references ({references.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {references.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              No reference assets registered yet.
            </p>
          ) : (
            <ul className="divide-y divide-border/70">
              {references.map((ref) => (
                <li key={ref.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileVideo className="h-4 w-4 shrink-0 text-secondary" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {ref.source_type === "url"
                          ? ref.original_url
                          : String(ref.metadata?.original_filename ?? ref.storage_key ?? ref.id)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {ref.source_type.toUpperCase()} · {ref.mime_type ?? ref.url_policy_status ?? "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        ref.processing_status === "ready"
                          ? "success"
                          : ref.processing_status === "rejected"
                            ? "danger"
                            : "muted"
                      }
                    >
                      {ref.processing_status}
                    </Badge>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(ref.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-red-300" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
