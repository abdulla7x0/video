"use client";

import Link from "next/link";
import { Crown, Play, Sparkles } from "lucide-react";
import type { LaunchSkill } from "@/lib/skills/launch-catalog";
import { Badge } from "@/components/ui/badge";

export function LaunchSkillPreview({
  skill,
  className = "",
  controls = false,
}: {
  skill: Pick<
    LaunchSkill,
    "slug" | "title" | "visualPattern" | "accentColor" | "secondaryAccent" | "aspectRatio" | "demoVideoUrl" | "demoPosterUrl"
  >;
  className?: string;
  controls?: boolean;
}) {
  const videoSrc = skill.demoVideoUrl ?? `/demos/${skill.slug}.mp4`;
  const posterSrc = skill.demoPosterUrl ?? `/demos/${skill.slug}.jpg`;

  return (
    <div className={`group relative overflow-hidden bg-zinc-950 ${className}`}>
      <video
        src={videoSrc}
        poster={posterSrc}
        autoPlay
        loop
        muted
        playsInline
        controls={controls}
        preload="metadata"
        aria-label={`${skill.title} demo preview video`}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
      {!controls ? (
        <>
          <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-zinc-100 backdrop-blur">
            <Play className="h-2.5 w-2.5 fill-current text-primary" />
            Demo
          </span>
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[10px] text-zinc-200 backdrop-blur">
            {skill.aspectRatio}
          </span>
        </>
      ) : null}
    </div>
  );
}

export function LaunchSkillCard({ skill }: { skill: LaunchSkill }) {
  return (
    <Link
      href={`/skills/${skill.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-primary/50"
    >
      <div className="relative h-44 w-full overflow-hidden border-b border-border">
        <LaunchSkillPreview skill={skill} className="h-full w-full" />
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5">
          {skill.accessLevel === "premium" ? (
            <Badge variant="pro" className="bg-black/75 backdrop-blur">
              <Crown className="h-2.5 w-2.5" />
              Premium
            </Badge>
          ) : (
            <Badge className="border-success/40 bg-success/90 text-zinc-950 font-semibold">
              <Sparkles className="h-2.5 w-2.5" />
              Free
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span className="font-medium">{skill.category}</span>
            <span>{skill.format === "short_form" ? "Shorts" : "Long-form"}</span>
          </div>
          <h3 className="mt-1.5 text-base font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
            {skill.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {skill.tagline}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <span className="rounded-md bg-surface-raised px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            {skill.supportedDurations.join(" / ")}
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">v{skill.version}</span>
        </div>
      </div>
    </Link>
  );
}
