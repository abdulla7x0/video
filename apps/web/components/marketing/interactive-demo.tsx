"use client";

import { useState } from "react";
import {
  AudioLines,
  Clapperboard,
  Eye,
  FileText,
  Film,
  Layers,
  ScanSearch,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const DEMO_STEPS = [
  {
    id: "idea",
    label: "1. Idea & Reference",
    icon: Sparkles,
    summary: "User selects Documentary Studio and enters a plain-language brief.",
    payload: {
      studio: "documentary",
      title: "What Happens Inside a Black Hole",
      settings: { duration: "60s", ratio: "9:16", resolution: "720p", subtitles: true },
      references: "Optional uploaded clip or permitted URL",
    },
  },
  {
    id: "analyze",
    label: "2. Style Analysis",
    icon: ScanSearch,
    summary: "Reference Analysis Agent extracts visual pacing, palette, and camera language.",
    payload: {
      visual_style: "cinematic 3D documentary",
      camera_language: ["slow tracking shots", "wide establishing shots"],
      color_palette: ["dark blue", "warm orange"],
      editing: { pace: "medium", transitions: "cinematic cuts" },
    },
  },
  {
    id: "script",
    label: "3. Script & Storyboard",
    icon: FileText,
    summary: "Gemini creates structured narration and retryable scene-by-scene JSON.",
    payload: {
      scenes: [
        { scene: 1, duration: "5s", role: "Opening hook" },
        { scene: 2, duration: "8s", role: "Main explanation" },
        { scene: 3, duration: "8s", role: "Visual demonstration" },
        { scene: 4, duration: "8s", role: "Cinematic sequence" },
      ],
      total_scenes: 8,
      target_duration_seconds: 60,
    },
  },
  {
    id: "generate",
    label: "4. Media & Audio",
    icon: Layers,
    summary: "Provider adapters generate scene assets, video clips, voiceover, and music.",
    payload: {
      assets: "Reference images & backgrounds",
      video_clips: "Generated asynchronously via capability-checked models",
      audio: "TTS narration + licensed background music bed",
      retries: "Per-scene retry without restarting the project",
    },
  },
  {
    id: "assemble",
    label: "5. Assembly & QC",
    icon: Film,
    summary: "Dedicated FFmpeg worker normalizes clips, mixes audio, burns subtitles, and validates.",
    payload: {
      renderer: "Dedicated container worker (FFmpeg)",
      checks: ["duration", "missing clips", "audio sync", "export integrity"],
      output: "Private R2 MP4 + signed download URL",
    },
  },
] as const;

export function InteractiveDemo() {
  const [activeId, setActiveId] = useState<(typeof DEMO_STEPS)[number]["id"]>("idea");
  const activeStep = DEMO_STEPS.find((step) => step.id === activeId) ?? DEMO_STEPS[0];
  const ActiveIcon = activeStep.icon;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface/90 shadow-2xl shadow-black/40">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/60 px-5 py-3.5">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <Clapperboard className="h-4 w-4 text-primary" />
          <span>Production Pipeline Preview</span>
        </div>
        <Badge variant="secondary">Interactive Walkthrough — Not Live Generation</Badge>
      </div>

      <div className="grid lg:grid-cols-12">
        <div className="flex gap-1.5 overflow-x-auto border-b border-border p-3 lg:col-span-4 lg:flex-col lg:border-b-0 lg:border-r lg:p-4">
          {DEMO_STEPS.map((step) => {
            const Icon = step.icon;
            const active = step.id === activeStep.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveId(step.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition-all lg:w-full lg:text-sm",
                  active
                    ? "bg-primary/15 text-foreground ring-1 ring-primary/40"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", active ? "text-primary" : "text-muted-foreground")} />
                <span>{step.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-4 p-5 lg:col-span-8 lg:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 text-secondary ring-1 ring-white/10">
              <ActiveIcon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-foreground">{activeStep.label}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{activeStep.summary}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-background/80 p-4">
            <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-wider text-muted-foreground">
              <span>Structured Stage Contract (Illustrative)</span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3 w-3" />
                JSON
              </span>
            </div>
            <pre className="overflow-x-auto text-xs leading-relaxed text-sky-200/90">
              {JSON.stringify(activeStep.payload, null, 2)}
            </pre>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <AudioLines className="h-3.5 w-3.5 text-primary" />
              Separate audio adapter
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-secondary" />
              Zod-validated stage schemas
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
