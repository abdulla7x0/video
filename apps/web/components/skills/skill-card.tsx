import Link from "next/link";
import { Crown, Sparkles } from "lucide-react";
import { SkillPreviewVisual } from "@/components/skills/skill-preview-visual";
import type { SkillDefinition } from "@/lib/skills/types";
import { Badge } from "@/components/ui/badge";

const DIFFICULTY_DOTS: Record<SkillDefinition["difficulty"], number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

export function SkillCard({ skill }: { skill: SkillDefinition }) {
  const dots = DIFFICULTY_DOTS[skill.difficulty];

  return (
    <Link
      href={`/skills/${skill.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-primary/50"
    >
      <div className="relative h-44 w-full overflow-hidden border-b border-border">
        <SkillPreviewVisual skill={skill} className="h-full w-full" />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          {skill.isPremium ? (
            <Badge variant="pro" className="bg-black/75 backdrop-blur">
              <Crown className="h-2.5 w-2.5" />
              Pro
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
            <span className="font-medium">{skill.categoryName}</span>
            <span
              className="inline-flex items-center gap-1 capitalize"
              title={`Difficulty: ${skill.difficulty}`}
            >
              <span className="flex gap-0.5">
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className={`h-1.5 w-1.5 rounded-full ${
                      n <= dots ? "bg-primary" : "bg-muted-foreground/25"
                    }`}
                  />
                ))}
              </span>
              <span className="ml-0.5">{skill.difficulty}</span>
            </span>
          </div>

          <h3 className="mt-1.5 text-base font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
            {skill.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {skill.tagline}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <div className="flex flex-wrap gap-1">
            {skill.toolsRequired.slice(0, 2).map((tool) => (
              <span
                key={tool}
                className="rounded-md bg-surface-raised px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
              >
                {tool}
              </span>
            ))}
          </div>
          <span className="font-mono text-[10px] text-muted-foreground">
            v{skill.version}
          </span>
        </div>
      </div>
    </Link>
  );
}
