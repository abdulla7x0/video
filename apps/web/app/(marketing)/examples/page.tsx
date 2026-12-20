"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getAllStudios } from "@ai-video-studio/studio-config";
import type { StudioSlug } from "@ai-video-studio/shared-types";
import { StudioVisual } from "@/components/studio-visual";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { IntegrationNotice } from "@/components/ui/integration-notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

const FORMAT_BLUEPRINTS: Array<{
  id: string;
  studio: StudioSlug;
  title: string;
  duration: string;
  ratio: string;
  brief: string;
}> = [
  {
    id: "bp-1",
    studio: "stickman",
    title: "Why Sleep Deprivation Breaks Memory",
    duration: "60s",
    ratio: "9:16",
    brief: "Minimalist 2D character moving across a moody 3D desk and brain-model set with quick visual analogies.",
  },
  {
    id: "bp-2",
    studio: "documentary",
    title: "What Happens When You Fall Into a Black Hole",
    duration: "60s",
    ratio: "16:9",
    brief: "Research-backed narration paired with event-horizon visualizations, orbital scale diagrams, and dramatic pacing.",
  },
  {
    id: "bp-3",
    studio: "pixel-3d",
    title: "How DNS Resolves a Website in Milliseconds",
    duration: "45s",
    ratio: "9:16",
    brief: "Isometric voxel packets bouncing between browser, resolver, root, and authoritative servers on the beat.",
  },
  {
    id: "bp-4",
    studio: "roblox-story",
    title: "The Mystery Locker at Midnight",
    duration: "60s",
    ratio: "9:16",
    brief: "Original blocky 3D characters inside a consistent hallway environment with dialogue-driven reaction cuts.",
  },
  {
    id: "bp-5",
    studio: "photorealistic-3d",
    title: "Inside a Solid-State Battery Cell",
    duration: "60s",
    ratio: "16:9",
    brief: "Macro cutaway renders with volumetric studio lighting illustrating ion transport across layers.",
  },
  {
    id: "bp-6",
    studio: "cinematic-documentary",
    title: "The Construction of Ancient Roman Aqueducts",
    duration: "90s",
    ratio: "16:9",
    brief: "Atmospheric multi-scene historical recreation with steady tracking shots and period-accurate textures.",
  },
  {
    id: "bp-7",
    studio: "2d-animation",
    title: "A Short Story About Starting Over",
    duration: "60s",
    ratio: "16:9",
    brief: "Cohesive illustrated character sheet animated across layered painted backgrounds with gentle parallax.",
  },
];

export default function ExamplesPage() {
  const studios = getAllStudios();
  const [filter, setFilter] = useState<StudioSlug | "all">("all");

  const visible =
    filter === "all" ? FORMAT_BLUEPRINTS : FORMAT_BLUEPRINTS.filter((item) => item.studio === filter);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-16 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Format Showcase"
        title="Sample production blueprints"
        description="No fabricated testimonials or fake view counts. These blueprints show the intended format structure for each studio before real rendered sample reels are published."
      />

      <IntegrationNotice
        title="Real rendered videos pending"
        description="Playable MP4 examples will be added only after real end-to-end generation passes testing in Phases 6–8."
        phase="Phases 6–8"
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
            filter === "all"
              ? "border-primary bg-primary/15 text-foreground"
              : "border-border bg-surface text-muted-foreground hover:text-foreground",
          )}
        >
          All studios
        </button>
        {studios.map((studio) => (
          <button
            key={studio.slug}
            type="button"
            onClick={() => setFilter(studio.slug)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              filter === studio.slug
                ? "border-primary bg-primary/15 text-foreground"
                : "border-border bg-surface text-muted-foreground hover:text-foreground",
            )}
          >
            {studio.name.replace(" Studio", "")}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((item) => {
          const studio = studios.find((s) => s.slug === item.studio);
          return (
            <Card key={item.id} className="flex flex-col overflow-hidden">
              <div className="p-3 pb-0">
                <StudioVisual slug={item.studio} className="aspect-[16/9] w-full" />
              </div>
              <CardContent className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="muted">{studio?.name ?? item.studio}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {item.duration} · {item.ratio}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">{item.brief}</p>
                <div className="mt-auto pt-2">
                  <Link
                    href={`/dashboard/create?studio=${item.studio}&prompt=${encodeURIComponent(item.brief)}`}
                    className={buttonVariants({ variant: "outline", size: "sm", className: "w-full" })}
                  >
                    Load in workspace
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
