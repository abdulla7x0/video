import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { StudioDefinition } from "@ai-video-studio/studio-config";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { StudioVisual } from "@/components/studio-visual";

export function StudioCard({
  studio,
  showDetails = false,
}: {
  studio: StudioDefinition;
  showDetails?: boolean;
}) {
  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40">
      <div className="p-3 pb-0">
        <StudioVisual slug={studio.slug} className="aspect-[16/9] w-full" />
      </div>
      <CardContent className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
              {String(studio.order).padStart(2, "0")} · {studio.releaseTarget.toUpperCase()}
            </p>
            <h3 className="mt-1 text-base font-semibold text-foreground">{studio.name}</h3>
          </div>
          <Badge variant={studio.operational ? "success" : "muted"}>
            {studio.operational ? "Live" : "Pipeline Pending"}
          </Badge>
        </div>

        <p className="text-sm leading-relaxed text-muted-foreground">
          {showDetails ? studio.description : studio.tagline}
        </p>

        {showDetails ? (
          <ul className="space-y-1.5 text-xs text-muted-foreground">
            {studio.highlights.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-auto flex items-center justify-between pt-3 text-xs">
          <span className="text-muted-foreground">
            Default: {studio.defaultSettings.durationSeconds}s ·{" "}
            {studio.defaultSettings.aspectRatio}
          </span>
          <Link
            href={`/dashboard/create?studio=${studio.slug}`}
            className="inline-flex items-center gap-1 font-medium text-secondary transition-colors group-hover:text-foreground"
          >
            Preview setup
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
