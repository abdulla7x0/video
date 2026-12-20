import type { StudioSlug } from "@ai-video-studio/shared-types";
import { cn } from "@/lib/utils";

const STUDIO_THEMES: Record<
  StudioSlug,
  {
    gradient: string;
    accent: string;
    label: string;
  }
> = {
  stickman: {
    gradient: "from-violet-950 via-[#15182b] to-sky-950",
    accent: "text-violet-300",
    label: "2D IN 3D WORLD",
  },
  documentary: {
    gradient: "from-slate-950 via-[#162033] to-cyan-950",
    accent: "text-sky-300",
    label: "EXPLAINER 3D",
  },
  "pixel-3d": {
    gradient: "from-indigo-950 via-[#1c1a36] to-fuchsia-950",
    accent: "text-fuchsia-300",
    label: "VOXEL MOTION",
  },
  "roblox-story": {
    gradient: "from-blue-950 via-[#142038] to-violet-950",
    accent: "text-blue-300",
    label: "BLOCKY 3D STORY",
  },
  "photorealistic-3d": {
    gradient: "from-zinc-950 via-[#171d29] to-indigo-950",
    accent: "text-cyan-200",
    label: "PHOTOREAL 3D",
  },
  "cinematic-documentary": {
    gradient: "from-amber-950/60 via-[#1a1622] to-slate-950",
    accent: "text-amber-200",
    label: "LONG-FORM CINEMA",
  },
  "2d-animation": {
    gradient: "from-purple-950 via-[#1e1730] to-rose-950/80",
    accent: "text-purple-200",
    label: "2D ILLUSTRATED",
  },
};

function StudioArtwork({ slug }: { slug: StudioSlug }) {
  switch (slug) {
    case "stickman":
      return (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="sm-floor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <polygon points="0,85 240,85 240,120 0,120" fill="url(#sm-floor)" />
          <line x1="0" y1="85" x2="240" y2="85" stroke="#8B5CF6" strokeOpacity="0.35" />
          <line x1="120" y1="85" x2="20" y2="120" stroke="#38BDF8" strokeOpacity="0.2" />
          <line x1="120" y1="85" x2="220" y2="120" stroke="#38BDF8" strokeOpacity="0.2" />
          <circle cx="96" cy="40" r="10" fill="none" stroke="#F8FAFC" strokeWidth="3.5" />
          <line x1="96" y1="50" x2="96" y2="75" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="96" y1="58" x2="78" y2="68" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="96" y1="58" x2="116" y2="50" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="96" y1="75" x2="82" y2="96" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="96" y1="75" x2="111" y2="95" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="148" y="34" width="48" height="51" rx="6" fill="#38BDF8" fillOpacity="0.14" stroke="#38BDF8" strokeOpacity="0.45" />
          <circle cx="172" cy="54" r="11" fill="#8B5CF6" fillOpacity="0.35" />
        </svg>
      );
    case "documentary":
      return (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          <circle cx="168" cy="60" r="34" fill="#38BDF8" fillOpacity="0.12" stroke="#38BDF8" strokeOpacity="0.45" />
          <circle cx="168" cy="60" r="22" fill="none" stroke="#8B5CF6" strokeOpacity="0.5" strokeDasharray="4 4" />
          <circle cx="168" cy="60" r="8" fill="#0B0D12" stroke="#F8FAFC" strokeOpacity="0.8" />
          <rect x="32" y="34" width="76" height="10" rx="5" fill="#F8FAFC" fillOpacity="0.16" />
          <rect x="32" y="52" width="56" height="6" rx="3" fill="#38BDF8" fillOpacity="0.45" />
          <rect x="32" y="66" width="66" height="6" rx="3" fill="#8B5CF6" fillOpacity="0.45" />
          <rect x="32" y="80" width="40" height="6" rx="3" fill="#F8FAFC" fillOpacity="0.2" />
        </svg>
      );
    case "pixel-3d":
      return (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          {[
            [70, 58, "#8B5CF6"],
            [102, 46, "#38BDF8"],
            [134, 54, "#A78BFA"],
            [86, 70, "#6366F1"],
            [118, 66, "#0EA5E9"],
            [150, 72, "#C084FC"],
          ].map(([x, y, fill], idx) => (
            <g key={idx}>
              <rect
                x={Number(x)}
                y={Number(y)}
                width="26"
                height="26"
                rx="3"
                fill={String(fill)}
                fillOpacity="0.45"
                stroke="#F8FAFC"
                strokeOpacity="0.25"
              />
              <rect
                x={Number(x) + 4}
                y={Number(y) + 4}
                width="10"
                height="10"
                rx="1.5"
                fill="#FFFFFF"
                fillOpacity="0.16"
              />
            </g>
          ))}
        </svg>
      );
    case "roblox-story":
      return (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          <rect x="52" y="76" width="136" height="22" rx="4" fill="#38BDF8" fillOpacity="0.12" stroke="#38BDF8" strokeOpacity="0.3" />
          <rect x="86" y="28" width="22" height="20" rx="4" fill="#F8FAFC" fillOpacity="0.82" />
          <rect x="80" y="50" width="34" height="30" rx="4" fill="#8B5CF6" fillOpacity="0.8" />
          <rect x="136" y="34" width="20" height="18" rx="4" fill="#F8FAFC" fillOpacity="0.65" />
          <rect x="131" y="54" width="30" height="26" rx="4" fill="#38BDF8" fillOpacity="0.7" />
        </svg>
      );
    case "photorealistic-3d":
      return (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="pr-orb" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.95" />
              <stop offset="38%" stopColor="#38BDF8" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#0B0D12" stopOpacity="0.9" />
            </radialGradient>
          </defs>
          <ellipse cx="120" cy="96" rx="56" ry="8" fill="#38BDF8" fillOpacity="0.18" />
          <circle cx="120" cy="58" r="32" fill="url(#pr-orb)" />
          <ellipse cx="120" cy="58" rx="56" ry="12" fill="none" stroke="#8B5CF6" strokeOpacity="0.55" transform="rotate(-14 120 58)" />
        </svg>
      );
    case "cinematic-documentary":
      return (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          <rect x="0" y="0" width="240" height="18" fill="#0B0D12" />
          <rect x="0" y="102" width="240" height="18" fill="#0B0D12" />
          <circle cx="176" cy="48" r="18" fill="#F59E0B" fillOpacity="0.28" />
          <polygon points="0,102 68,52 132,88 186,44 240,102" fill="#0B0D12" fillOpacity="0.65" />
          <line x1="20" y1="88" x2="220" y2="88" stroke="#F59E0B" strokeOpacity="0.3" />
        </svg>
      );
    case "2d-animation":
      return (
        <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true">
          <rect x="34" y="22" width="84" height="60" rx="8" fill="#8B5CF6" fillOpacity="0.2" stroke="#8B5CF6" strokeOpacity="0.45" />
          <rect x="122" y="34" width="84" height="60" rx="8" fill="#38BDF8" fillOpacity="0.18" stroke="#38BDF8" strokeOpacity="0.45" />
          <path d="M50 62 Q74 34 102 60" fill="none" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.8" />
          <circle cx="152" cy="58" r="10" fill="#F8FAFC" fillOpacity="0.7" />
          <path d="M168 74 L190 52" stroke="#C084FC" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
  }
}

export function StudioVisual({
  slug,
  className,
}: {
  slug: StudioSlug;
  className?: string;
}) {
  const theme = STUDIO_THEMES[slug];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br",
        theme.gradient,
        className,
      )}
    >
      <StudioArtwork slug={slug} />
      <span
        className={cn(
          "absolute bottom-2.5 left-3 rounded-full border border-white/15 bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] backdrop-blur",
          theme.accent,
        )}
      >
        {theme.label}
      </span>
    </div>
  );
}
