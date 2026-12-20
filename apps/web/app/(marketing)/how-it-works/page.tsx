import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";

const STAGES = [
  { num: "01", name: "Reference Analysis Agent", tech: "Gemini multimodal", detail: "Analyzes permitted uploaded media for visual style, pacing, transitions, camera language, and color palette." },
  { num: "02", name: "Creative Director Agent", tech: "Gemini", detail: "Selects visual approach, format pacing, and structural arc aligned with the chosen studio." },
  { num: "03", name: "Scriptwriter Agent", tech: "Gemini", detail: "Writes original hooks, narration, dialogue, transitions, and ending with version history." },
  { num: "04", name: "Storyboard Agent", tech: "Gemini + Zod JSON", detail: "Splits the script into individual scenes with prompts, camera directions, durations, and continuity markers." },
  { num: "05", name: "Asset Generation Agent", tech: "Image provider adapter", detail: "Creates reference frames, characters, and background assets for visual consistency." },
  { num: "06", name: "Video Generation Agent", tech: "fal.ai adapter + capability registry", detail: "Generates individual video clips asynchronously per scene so failed clips can be retried alone." },
  { num: "07", name: "Audio Agent", tech: "TTS + audio adapter", detail: "Generates narration, background music, and audio normalization." },
  { num: "08", name: "Video Assembly Agent", tech: "Dedicated FFmpeg worker", detail: "Normalizes frame rates and resolutions, combines scenes, mixes audio, and burns optional subtitles." },
  { num: "09", name: "Quality Control Agent", tech: "Automated validation", detail: "Verifies duration, missing clips, audio sync, and export integrity before completion." },
  { num: "10", name: "Final Export", tech: "Private Cloudflare R2", detail: "Stores the finished MP4 privately and delivers a signed download URL inside the dashboard." },
] as const;

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-16 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Architecture & Workflow"
        title="How automatic production works"
        description="Instead of asking a single model to render one continuous 60-second video, AI Video Studio orchestrates ten specialized software stages with persistent state and retryable scenes."
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {STAGES.map((stage) => (
          <Card key={stage.num} className="bg-surface/80">
            <CardContent className="space-y-2.5 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-secondary">Stage {stage.num}</span>
                <Badge variant="muted">{stage.tech}</Badge>
              </div>
              <h3 className="text-base font-semibold text-foreground">{stage.name}</h3>
              <p className="text-xs leading-relaxed text-muted-foreground">{stage.detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-primary/30 bg-gradient-to-r from-primary/10 via-surface to-secondary/10">
        <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Try the creation workspace layout</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Configure a studio, idea, reference inputs, and output settings in one place.
            </p>
          </div>
          <Link href="/dashboard/create" className={buttonVariants({ variant: "accent" })}>
            Open workspace
            <ArrowRight className="h-4 w-4" />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
