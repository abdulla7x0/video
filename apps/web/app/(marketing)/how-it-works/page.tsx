import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const STAGES = [
  { n: "01", title: "Input validation", out: "Validated project & settings" },
  { n: "02", title: "Research & planning", out: "Structured factual outline" },
  { n: "03", title: "Scriptwriting", out: "Narration & scene text" },
  { n: "04", title: "Storyboarding", out: "Structured storyboard JSON" },
  { n: "05", title: "Visual generation", out: "Batched images & video clips (fal.ai)" },
  { n: "06", title: "Narration", out: "Speech segments (ElevenLabs / Google TTS)" },
  { n: "07", title: "Sound design", out: "Licensed/uploaded music & SFX stems" },
  { n: "08", title: "FFmpeg assembly", out: "Clips, audio ducking & subtitles" },
  { n: "09", title: "Quality checks", out: "Duration, loudness & missing-scene QC" },
  { n: "10", title: "Delivery", out: "Signed MP4 download from private R2" },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-content px-4 py-14 sm:px-6">
      <div className="mb-10 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">How it works</p>
        <h1 className="font-display mt-2 text-3xl font-bold text-foreground sm:text-4xl">
          One 10-stage hosted production pipeline
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Every project pins the exact approved skill version. Long-form videos run in scene batches inside our isolated worker so a failed scene can be retried without destroying completed assets.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {STAGES.map((s) => (
          <Card key={s.n} className="bg-surface">
            <CardContent className="space-y-2 p-4">
              <span className="font-mono text-xs font-bold text-primary">{s.n}</span>
              <h2 className="text-sm font-semibold text-foreground">{s.title}</h2>
              <p className="text-xs text-muted-foreground">{s.out}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-2">
        <Card className="bg-surface">
          <CardContent className="space-y-2 p-6">
            <h3 className="text-base font-semibold text-foreground">Short-form profile (9:16)</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              15–90 seconds · Fast hooks · Smaller scene counts · Prominent captions · Optimized pacing for Shorts, TikTok &amp; Reels.
            </p>
          </CardContent>
        </Card>
        <Card className="bg-surface">
          <CardContent className="space-y-2 p-6">
            <h3 className="text-base font-semibold text-foreground">Long-form profile (16:9)</h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              5–20 minutes · Chapters · Extended narration · Batched scenes for safe recovery · Configurable subtitles.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/skills" className={buttonVariants({ variant: "accent" })}>
          Explore skills <ArrowRight className="ml-2 h-4 w-4" />
        </Link>
        <Link href="/pricing" className={buttonVariants({ variant: "outline" })}>
          Pricing &amp; credits
        </Link>
      </div>
    </div>
  );
}
