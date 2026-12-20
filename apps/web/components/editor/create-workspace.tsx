"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Circle,
  Link2,
  Sparkles,
  Subtitles,
} from "lucide-react";
import { getAllStudios } from "@ai-video-studio/studio-config";
import type {
  AspectRatio,
  DurationOptionSeconds,
  GenerationQuality,
  MusicMood,
  Resolution,
  StudioSlug,
} from "@ai-video-studio/shared-types";
import { StudioVisual } from "@/components/studio-visual";
import { UploadDropzone } from "@/components/upload/upload-dropzone";
import { VideoPlayerShell } from "@/components/video-player/video-player-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";
import { cn } from "@/lib/utils";

const DURATION_OPTIONS: DurationOptionSeconds[] = [15, 30, 60, 90, 180, 300];
const RATIO_OPTIONS: AspectRatio[] = ["9:16", "16:9", "1:1"];
const RESOLUTION_OPTIONS: Resolution[] = ["720p", "1080p"];
const MUSIC_OPTIONS: MusicMood[] = ["none", "cinematic", "energetic", "ambient"];
const QUALITY_OPTIONS: GenerationQuality[] = ["standard", "high"];
const PIPELINE_STEPS = [
  "Reference Analysis",
  "Creative Direction",
  "Scriptwriting",
  "Storyboarding (JSON)",
  "Asset Generation",
  "Video Clip Generation",
  "Audio & Narration",
  "FFmpeg Assembly",
  "Quality Control",
] as const;

export function CreateWorkspace() {
  const studios = getAllStudios();
  const searchParams = useSearchParams();

  const initialStudio = useMemo<StudioSlug>(() => {
    const param = searchParams.get("studio");
    return studios.some((s) => s.slug === param) ? (param as StudioSlug) : "documentary";
  }, [searchParams, studios]);

  const [selectedStudio, setSelectedStudio] = useState<StudioSlug>(initialStudio);
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState(searchParams.get("prompt") ?? "");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [durationSeconds, setDurationSeconds] = useState<DurationOptionSeconds>(60);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
  const [resolution, setResolution] = useState<Resolution>("720p");
  const [language, setLanguage] = useState("en");
  const [voice, setVoice] = useState("default");
  const [music, setMusic] = useState<MusicMood>("cinematic");
  const [subtitles, setSubtitles] = useState(true);
  const [quality, setQuality] = useState<GenerationQuality>("standard");
  const [fileCount, setFileCount] = useState(0);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [previewPayload, setPreviewPayload] = useState<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftMessage, setDraftMessage] = useState<string | null>(null);

  useEffect(() => {
    setSelectedStudio(initialStudio);
    const paramPrompt = searchParams.get("prompt");
    if (paramPrompt) {
      setPrompt(paramPrompt);
    }
  }, [initialStudio, searchParams]);

  const studioObj = studios.find((s) => s.slug === selectedStudio) ?? studios[0];

  async function handleSaveDraft() {
    setSavingDraft(true);
    setDraftMessage(null);
    try {
      const res = await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studio_slug: selectedStudio,
          title: title.trim() || "Untitled video project",
          prompt: prompt.trim() || "Draft idea",
          settings: {
            durationSeconds,
            aspectRatio,
            resolution,
            language,
            music,
            subtitles,
            quality,
          },
        }),
      });
      const data = (await res.json()) as {
        project?: { id: string };
        error?: { message?: string };
      };
      if (!res.ok) {
        setDraftMessage(data.error?.message ?? "Could not save draft project.");
        return;
      }
      setDraftMessage(`Draft saved to database (ID: ${data.project?.id}).`);
    } catch {
      setDraftMessage("Network error while saving draft project.");
    } finally {
      setSavingDraft(false);
    }
  }

  function handleBuildPreview() {
    const payload = {
      studio: selectedStudio,
      title: title.trim() || "Untitled video project",
      prompt: prompt.trim() || "(Describe your idea in Stage 2)",
      reference_uploads_selected: fileCount,
      reference_url: referenceUrl.trim() || null,
      rights_confirmed: rightsConfirmed,
      settings: {
        duration_seconds: durationSeconds,
        aspect_ratio: aspectRatio,
        resolution,
        language,
        voice_id: voice,
        music,
        subtitles,
        quality,
      },
      generation_mode: "automatic",
    };
    setPreviewPayload(JSON.stringify(payload, null, 2));
  }

  const aspectClass =
    aspectRatio === "9:16"
      ? "aspect-[9/16] max-w-[260px] mx-auto"
      : aspectRatio === "1:1"
        ? "aspect-square max-w-[320px] mx-auto"
        : "aspect-video";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="secondary" className="mb-2">
            6-Stage Creation Workspace
          </Badge>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Create Video
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Describe your idea, configure settings, and preview the structured production request.
          </p>
        </div>
        <Badge variant="muted">Selected: {studioObj?.name}</Badge>
      </div>

      <IntegrationNotice
        title="Live generation connects in Phases 4–8"
        description="This interactive workspace builds and previews the exact request shape without running fake progress bars or simulated renders."
        phase="UI Preview"
      />

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {/* Stage 1 */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">Stage 1 — Choose a studio</CardTitle>
                <Badge variant="muted">7 styles · 1 engine</Badge>
              </div>
              <CardDescription>
                Pick the visual identity that best fits your video.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {studios.map((studio) => {
                const active = studio.slug === selectedStudio;
                return (
                  <button
                    key={studio.slug}
                    type="button"
                    onClick={() => {
                      setSelectedStudio(studio.slug);
                      setAspectRatio(studio.defaultSettings.aspectRatio);
                      setResolution(studio.defaultSettings.resolution);
                      setDurationSeconds(studio.defaultSettings.durationSeconds);
                    }}
                    className={cn(
                      "flex flex-col rounded-xl border p-2.5 text-left transition-all",
                      active
                        ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                        : "border-border bg-background/50 hover:border-primary/40",
                    )}
                  >
                    <StudioVisual slug={studio.slug} className="aspect-[16/9] w-full rounded-lg" />
                    <div className="mt-2.5 flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-semibold text-foreground">
                        {studio.name.replace(" Studio", "")}
                      </span>
                      {active ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                      ) : (
                        <span className="text-[10px] uppercase text-muted-foreground">
                          {studio.releaseTarget}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Stage 2 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Stage 2 — Enter the idea</CardTitle>
              <CardDescription>
                No prompts or camera jargon needed. Describe what you want the video to cover.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="project-title">Project title</Label>
                <Input
                  id="project-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. What Happens Inside a Black Hole"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="project-prompt">Idea description</Label>
                <Textarea
                  id="project-prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Explain what happens when someone falls into a black hole. Create a cinematic 3D documentary, approximately 60 seconds long."
                />
              </div>
            </CardContent>
          </Card>

          {/* Stage 3 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Stage 3 — Add references (optional)</CardTitle>
              <CardDescription>
                Upload files you have the rights to use or paste a supported video URL.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <UploadDropzone onFilesSelected={(selected) => setFileCount(selected.length)} />

              <div className="space-y-1.5 pt-2">
                <Label htmlFor="reference-url">Supported video URL</Label>
                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="reference-url"
                    type="url"
                    value={referenceUrl}
                    onChange={(e) => setReferenceUrl(e.target.value)}
                    placeholder="https://... (verified server-side in Phase 4)"
                    className="pl-9"
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  No arbitrary downloading from YouTube or TikTok. Unsupported URLs will prompt you
                  to upload a permitted source file instead.
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-background/50 p-3 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={rightsConfirmed}
                  onChange={(e) => setRightsConfirmed(e.target.checked)}
                  className="mt-0.5 accent-violet-500"
                />
                <span>
                  I confirm I own or have permission to process any uploaded or linked reference
                  media.
                </span>
              </label>
            </CardContent>
          </Card>

          {/* Stage 4 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Stage 4 — Choose output settings</CardTitle>
              <CardDescription>
                Final availability depends on the selected model&apos;s capability registry (Phase
                6).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>Duration</Label>
                <div className="flex flex-wrap gap-2">
                  {DURATION_OPTIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setDurationSeconds(sec)}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                        durationSeconds === sec
                          ? "border-primary bg-primary/15 text-foreground"
                          : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {sec >= 60 ? `${sec / 60}m` : `${sec}s`}
                    </button>
                  ))}
                </div>
                {durationSeconds > 60 ? (
                  <p className="text-[11px] text-amber-300/90">
                    Note: Start with 15–60s videos in early releases to manage multi-scene
                    generation cost.
                  </p>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="opt-ratio">Aspect ratio</Label>
                  <select
                    id="opt-ratio"
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                    className="flex h-10 w-full rounded-lg border border-border bg-background/80 px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {RATIO_OPTIONS.map((ratio) => (
                      <option key={ratio} value={ratio}>
                        {ratio}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="opt-res">Resolution</Label>
                  <select
                    id="opt-res"
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value as Resolution)}
                    className="flex h-10 w-full rounded-lg border border-border bg-background/80 px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {RESOLUTION_OPTIONS.map((res) => (
                      <option key={res} value={res}>
                        {res}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="opt-lang">Language</Label>
                  <select
                    id="opt-lang"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-border bg-background/80 px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="ar">Arabic</option>
                    <option value="uz">Uzbek</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="opt-voice">Voice</Label>
                  <select
                    id="opt-voice"
                    value={voice}
                    onChange={(e) => setVoice(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-border bg-background/80 px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="default">Catalog loads in Phase 6</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="opt-music">Music</Label>
                  <select
                    id="opt-music"
                    value={music}
                    onChange={(e) => setMusic(e.target.value as MusicMood)}
                    className="flex h-10 w-full rounded-lg border border-border bg-background/80 px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {MUSIC_OPTIONS.map((mood) => (
                      <option key={mood} value={mood} className="capitalize">
                        {mood}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="opt-quality">Quality</Label>
                  <select
                    id="opt-quality"
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as GenerationQuality)}
                    className="flex h-10 w-full rounded-lg border border-border bg-background/80 px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {QUALITY_OPTIONS.map((q) => (
                      <option key={q} value={q} className="capitalize">
                        {q}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/50 px-4 py-3 text-sm">
                <span className="flex items-center gap-2 text-foreground">
                  <Subtitles className="h-4 w-4 text-secondary" />
                  Burn-in subtitles
                </span>
                <input
                  type="checkbox"
                  checked={subtitles}
                  onChange={(e) => setSubtitles(e.target.checked)}
                  className="h-4 w-4 accent-violet-500"
                />
              </label>
            </CardContent>
          </Card>
        </div>

        {/* Stages 5 & 6 Sticky Inspector */}
        <div className="space-y-6 xl:col-span-4">
          <div className="space-y-6 xl:sticky xl:top-24">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Stage 5 — Automatic production</CardTitle>
                <CardDescription>
                  Estimated credits will calculate server-side in Phase 9.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-xs">
                  {PIPELINE_STEPS.map((step) => (
                    <li key={step} className="flex items-center gap-2 text-muted-foreground">
                      <Circle className="h-3 w-3 shrink-0 text-border" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-col gap-2 pt-2">
                  <Button variant="accent" onClick={handleBuildPreview} className="w-full">
                    <Sparkles className="h-4 w-4" />
                    Preview generation request
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={handleSaveDraft}
                    disabled={savingDraft}
                    className="w-full"
                  >
                    {savingDraft ? "Saving draft..." : "Save draft project"}
                  </Button>
                  <Button variant="outline" disabled className="w-full">
                    Start real generation (Phase 7)
                  </Button>
                </div>

                {draftMessage ? (
                  <p className="rounded-lg border border-border bg-background/70 px-3 py-2 text-xs text-secondary">
                    {draftMessage}
                  </p>
                ) : null}

                {previewPayload ? (
                  <pre className="max-h-60 overflow-auto rounded-xl border border-border bg-background/90 p-3 text-[11px] leading-relaxed text-sky-200/90">
                    {previewPayload}
                  </pre>
                ) : null}
              </CardContent>
            </Card>

            <div className="space-y-2">
              <p className="px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Stage 6 — Final video ({aspectRatio})
              </p>
              <VideoPlayerShell aspectClass={aspectClass} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
