import { Download, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export function VideoPlayerShell({
  title = "Rendered output preview",
  subtitle = "Final MP4 preview and signed download URLs appear here after pipeline assembly.",
  aspectClass = "aspect-video",
  className,
}: {
  title?: string;
  subtitle?: string;
  aspectClass?: string;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-surface", className)}>
      <div
        className={cn(
          "relative flex w-full flex-col items-center justify-center bg-gradient-to-br from-[#0e1220] via-background to-[#19132b] px-6 text-center",
          aspectClass,
        )}
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/5 text-muted-foreground backdrop-blur">
          <Play className="ml-0.5 h-6 w-6" />
        </div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
        <span>No export rendered yet</span>
        <span className="inline-flex items-center gap-1.5 opacity-60">
          <Download className="h-3.5 w-3.5" />
          Download MP4
        </span>
      </div>
    </div>
  );
}
