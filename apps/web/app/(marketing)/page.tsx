import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  Check,
  Clapperboard,
  Cpu,
  FileText,
  Film,
  Layers,
  ScanSearch,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getAllStudios } from "@ai-video-studio/studio-config";
import { InteractiveDemo } from "@/components/marketing/interactive-demo";
import { StudioCard } from "@/components/studio-card";
import { StudioVisual } from "@/components/studio-visual";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";

const PIPELINE_HIGHLIGHTS = [
  {
    icon: ScanSearch,
    title: "Reference analysis",
    description: "Extract visual style, pacing, camera language, and palette from permitted uploads.",
  },
  {
    icon: FileText,
    title: "Script & storyboard",
    description: "Turn any plain-language idea into original narration and retryable scene-by-scene JSON.",
  },
  {
    icon: Layers,
    title: "Multi-provider generation",
    description: "Capability-checked adapters route each scene to suitable image and video models.",
  },
  {
    icon: AudioLines,
    title: "Voice & music mix",
    description: "Dedicated TTS narration, mood-matched background music, and optional subtitles.",
  },
  {
    icon: Film,
    title: "Dedicated FFmpeg worker",
    description: "Normalize frame rates, assemble scenes, mix audio, and export MP4 off-request.",
  },
  {
    icon: ShieldCheck,
    title: "Quality checks & retries",
    description: "Validate duration, missing clips, and audio sync before marking a video ready.",
  },
] as const;

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "/mo",
    summary: "Explore the workspace and studio pipeline.",
    features: ["Public registration", "Studio workspace access", "Credit estimation preview"],
    cta: "Start free",
    featured: false,
  },
  {
    name: "Starter",
    price: "$19",
    period: "/mo",
    summary: "For casual creators testing short-form ideas.",
    features: ["Monthly credit allocation", "720p exports", "Reference uploads"],
    cta: "Explore Starter",
    featured: false,
  },
  {
    name: "Creator",
    price: "$49",
    period: "/mo",
    summary: "For regular YouTube, TikTok, and educational creators.",
    features: ["Larger credit balance", "720p & 1080p options", "Priority job queue"],
    cta: "Explore Creator",
    featured: true,
  },
  {
    name: "Pro",
    price: "$99",
    period: "/mo",
    summary: "For heavy creators and faceless channels.",
    features: ["High monthly credit volume", "Additional credit packs", "Full production history"],
    cta: "Explore Pro",
    featured: false,
  },
] as const;

const FAQS = [
  {
    q: "Do I need to know prompts, 3D software, or video editing?",
    a: "No. Describe your idea in plain language, pick one of the seven studios, optionally attach a reference you have rights to use, and the platform coordinates scripting, storyboarding, visuals, narration, and assembly.",
  },
  {
    q: "Can I paste YouTube or TikTok URLs?",
    a: "URL references are validated against platform permissions and security checks (including SSRF protection). The platform never implements arbitrary downloading — if a URL cannot be legally retrieved via an authorized source, you can upload a file you have the rights to use.",
  },
  {
    q: "Are all seven studios live right now?",
    a: "The studio definitions and interface are ready in Phase 2, while live AI integrations, storage, billing, and FFmpeg assembly arrive in Phases 3–9. Each studio will only be marked live after passing real end-to-end tests.",
  },
  {
    q: "Why use credits instead of unlimited generation?",
    a: "Video generation models are priced per output second alongside image, voice, storage, and rendering costs. A transparent server-side credit ledger estimates costs upfront, reserves credits atomically, and refunds unused credits on permanent failure.",
  },
] as const;

export default function LandingPage() {
  const studios = getAllStudios();
  const exampleShowcases = studios.slice(0, 3);

  return (
    <div className="relative overflow-hidden">
      {/* Subtle hero radial glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[540px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(139,92,246,0.28),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-40 -z-10 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.14),transparent_65%)] blur-2xl"
      />

      {/* 1. Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-20 sm:px-6 sm:pt-28 lg:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <Badge variant="secondary" className="mb-6">
            <Sparkles className="h-3 w-3" />
            Public SaaS · Multi-Stage AI Production Engine
          </Badge>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-6xl">
            Your imagination.{" "}
            <span className="bg-gradient-to-r from-primary via-violet-300 to-secondary bg-clip-text text-transparent">
              Our AI production studio.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Turn an idea or permitted reference video into a scripted, storyboarded, voiced, and
            automatically assembled video across seven specialized visual studios.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/dashboard/create"
              className={buttonVariants({ variant: "accent", size: "xl" })}
            >
              Open creation workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/studios"
              className={buttonVariants({ variant: "secondary", size: "xl" })}
            >
              Explore seven studios
            </Link>
          </div>
          <p className="mt-5 text-xs text-muted-foreground">
            Phase 2 UI Preview · Real AI generation pipelines connect in Phases 3–9.
          </p>
        </Reveal>

        {/* 2. Interactive workflow preview */}
        <Reveal delay={0.12} className="mt-14">
          <InteractiveDemo />
        </Reveal>
      </section>

      {/* 3. Seven studio categories */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Specialized Studios"
            title="Seven visual styles, one shared production engine"
            description="Original, configurable studio styles for YouTube, TikTok, documentaries, explainers, and storytelling — without maintaining seven separate backends."
          />
          <Link
            href="/studios"
            className={buttonVariants({ variant: "outline", size: "default" })}
          >
            Compare all studios
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {studios.map((studio, index) => (
            <Reveal key={studio.slug} delay={Math.min(index * 0.04, 0.2)}>
              <StudioCard studio={studio} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* 4. How it works */}
      <section className="border-y border-border/70 bg-surface/35">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Production Pipeline"
            title="Built as a real orchestration pipeline, not a single prompt"
            description="Every video moves through modular stages with structured JSON contracts, per-scene retryability, and automated quality validation."
            align="center"
          />

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PIPELINE_HIGHLIGHTS.map((item, index) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delay={index * 0.04}>
                  <Card className="h-full border-border/80 bg-background/60">
                    <CardContent className="space-y-3 p-6">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </CardContent>
                  </Card>
                </Reveal>
              );
            })}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/how-it-works"
              className={buttonVariants({ variant: "secondary", size: "lg" })}
            >
              Read full pipeline architecture
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Example productions (honest format showcases — no fake metrics/testimonials) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="Format Showcases"
            title="See what each studio is designed to produce"
            description="Example production blueprints illustrating how ideas map to studio formats. Generated sample reels will be added after real pipeline verification."
          />
          <Link
            href="/examples"
            className={buttonVariants({ variant: "outline", size: "default" })}
          >
            View all formats
          </Link>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {exampleShowcases.map((studio) => (
            <Card key={studio.slug} className="overflow-hidden">
              <div className="p-3 pb-0">
                <StudioVisual slug={studio.slug} className="aspect-[16/9] w-full" />
              </div>
              <CardContent className="space-y-2 p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="muted">Blueprint</Badge>
                  <span className="text-xs text-muted-foreground">
                    {studio.defaultSettings.durationSeconds}s · {studio.defaultSettings.aspectRatio}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-foreground">{studio.name}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {studio.productionGuidelines.visualIdentity}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 6. Pricing */}
      <section className="border-t border-border/70 bg-surface/30">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Proposed Launch Plans"
            title="Subscription + transparent credits"
            description="Credit allocations are calibrated to real provider, audio, rendering, and storage costs. Enterprise custom plans are also supported."
            align="center"
          />

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((plan) => (
              <Card
                key={plan.name}
                className={
                  plan.featured
                    ? "relative flex flex-col border-primary/50 bg-gradient-to-b from-primary/10 to-surface"
                    : "flex flex-col"
                }
              >
                <CardContent className="flex flex-1 flex-col gap-5 p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-foreground">{plan.name}</h3>
                      {plan.featured ? <Badge variant="default">Popular</Badge> : null}
                    </div>
                    <p className="mt-2 flex items-baseline gap-1">
                      <span className="text-3xl font-semibold tracking-tight text-foreground">
                        {plan.price}
                      </span>
                      <span className="text-xs text-muted-foreground">{plan.period}</span>
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">{plan.summary}</p>
                  </div>

                  <ul className="space-y-2 text-xs text-muted-foreground">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-secondary" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/pricing"
                    className={buttonVariants({
                      variant: plan.featured ? "accent" : "secondary",
                      size: "default",
                      className: "mt-auto w-full",
                    })}
                  >
                    {plan.cta}
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ */}
      <section className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="FAQ"
          title="Common questions"
          align="center"
          className="mb-10"
        />
        <div className="space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-border bg-surface/80 px-5 py-4"
            >
              <summary className="cursor-pointer list-none text-sm font-semibold text-foreground">
                <div className="flex items-center justify-between gap-4">
                  <span>{item.q}</span>
                  <span className="text-muted-foreground transition-transform group-open:rotate-45">
                    +
                  </span>
                </div>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-primary/30 bg-gradient-to-r from-primary/15 via-surface to-secondary/15 p-8 text-center md:flex-row md:p-12 md:text-left">
          <div className="max-w-xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-secondary">
              <Cpu className="h-4 w-4" />
              Shared Production Engine
            </div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Explore the creator workspace
            </h2>
            <p className="text-sm text-muted-foreground">
              Walk through the 6-stage video creation flow, studio settings, and reference upload
              experience.
            </p>
          </div>
          <Link
            href="/dashboard/create"
            className={buttonVariants({ variant: "accent", size: "xl" })}
          >
            <Clapperboard className="h-4 w-4" />
            Launch workspace
          </Link>
        </div>
      </section>
    </div>
  );
}
