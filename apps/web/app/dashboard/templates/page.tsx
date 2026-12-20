import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getAllStudios } from "@ai-video-studio/studio-config";
import { StudioVisual } from "@/components/studio-visual";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const STARTER_BRIEFS: Record<string, string> = {
  stickman: "Explain how compound interest works in 60 seconds using a minimalist 2D stickman character walking through a 3D timeline.",
  documentary: "Explain what happens when someone falls into a black hole. Create a cinematic 3D documentary, approximately 60 seconds long.",
  "pixel-3d": "Show how a CPU executes one instruction per clock cycle inside a vibrant voxel computer city.",
  "roblox-story": "Tell a short suspenseful story about two original blocky characters discovering a hidden room behind a library.",
  "photorealistic-3d": "Visualize how a lithium-ion battery charges and discharges with realistic macro cutaway shots.",
  "cinematic-documentary": "Recreate the engineering behind ancient stone aqueducts across multi-scene atmospheric shots.",
  "2d-animation": "Tell a warm 60-second animated fable about persistence with a consistent illustrated lead character.",
};

export default function TemplatesPage() {
  const studios = getAllStudios();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Templates</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Starter creative briefs pre-configured for each studio. Click any template to load it
          into the creation workspace.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {studios.map((studio) => {
          const prompt = STARTER_BRIEFS[studio.slug] ?? studio.description;
          return (
            <Card key={studio.slug} className="flex flex-col overflow-hidden">
              <div className="p-3 pb-0">
                <StudioVisual slug={studio.slug} className="aspect-[16/9] w-full" />
              </div>
              <CardContent className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">{studio.name}</Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {studio.defaultSettings.durationSeconds}s
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{prompt}</p>
                <Link
                  href={`/dashboard/create?studio=${studio.slug}&prompt=${encodeURIComponent(prompt)}`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "mt-auto w-full",
                  })}
                >
                  Use template
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
