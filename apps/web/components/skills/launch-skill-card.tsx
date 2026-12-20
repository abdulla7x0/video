import Link from "next/link";
import { Crown, Sparkles } from "lucide-react";
import type { LaunchSkill } from "@/lib/skills/launch-catalog";
import { Badge } from "@/components/ui/badge";

export function LaunchSkillPreview({
  skill,
  className = "",
}: {
  skill: Pick<LaunchSkill, "visualPattern" | "accentColor" | "secondaryAccent" | "aspectRatio">;
  className?: string;
}) {
  const { visualPattern, accentColor, secondaryAccent, aspectRatio } = skill;
  return (
    <div
      className={`group relative overflow-hidden bg-zinc-950 ${className}`}
      style={{
        backgroundImage: `radial-gradient(ellipse 80% 70% at 50% 100%, ${accentColor}2A, transparent 70%), linear-gradient(160deg, #09090b 0%, #141418 100%)`,
      }}
    >
      <div
        className="absolute inset-0 opacity-20 transition-opacity duration-300 group-hover:opacity-35"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative flex h-full w-full items-center justify-center p-4">
        {visualPattern === "stickman" ? (
          <svg viewBox="0 0 180 110" className="h-full w-full max-w-[180px] transition-transform duration-300 group-hover:scale-105">
            <ellipse cx="90" cy="94" rx="52" ry="8" fill={accentColor} opacity="0.28" />
            <rect x="116" y="42" width="26" height="44" rx="3" fill="#18181c" stroke={secondaryAccent} strokeWidth="2" />
            <line x1="68" y1="68" x2="68" y2="88" stroke="#fafafa" strokeWidth="4" strokeLinecap="round" />
            <line x1="68" y1="68" x2="54" y2="88" stroke="#fafafa" strokeWidth="4" strokeLinecap="round" />
            <line x1="68" y1="45" x2="68" y2="68" stroke="#fafafa" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="68" y1="52" x2="108" y2="54" stroke="#fafafa" strokeWidth="4" strokeLinecap="round" />
            <line x1="68" y1="52" x2="48" y2="62" stroke="#fafafa" strokeWidth="4" strokeLinecap="round" />
            <circle cx="68" cy="30" r="13" fill="#fafafa" />
          </svg>
        ) : visualPattern === "vox" ? (
          <svg viewBox="0 0 180 110" className="h-full w-full max-w-[190px] transition-transform duration-300 group-hover:scale-105">
            <rect x="20" y="16" width="140" height="78" rx="4" fill="#f5f1e8" transform="rotate(-2 90 55)" />
            <rect x="34" y="32" width="76" height="10" fill={accentColor} opacity="0.9" />
            <rect x="34" y="50" width="22" height="28" fill="#18181b" />
            <rect x="64" y="46" width="22" height="32" fill={secondaryAccent} />
            <rect x="94" y="58" width="22" height="20" fill="#64748b" />
          </svg>
        ) : visualPattern === "pixel" ? (
          <svg viewBox="0 0 180 110" className="h-full w-full max-w-[180px] transition-transform duration-300 group-hover:-translate-y-1">
            <polygon points="90,22 128,42 90,62 52,42" fill={accentColor} />
            <polygon points="52,42 90,62 90,88 52,68" fill="#1e3a8a" />
            <polygon points="128,42 90,62 90,88 128,68" fill={secondaryAccent} />
          </svg>
        ) : visualPattern === "fern" ? (
          <svg viewBox="0 0 180 110" className="h-full w-full max-w-[190px] transition-transform duration-300 group-hover:scale-105">
            <rect x="26" y="18" width="128" height="74" rx="2" fill="#0f172a" stroke="#334155" />
            <path d="M26 70 L70 46 L112 62 L154 38 L154 92 L26 92 Z" fill="#1e293b" />
            <circle cx="112" cy="62" r="10" fill={accentColor} opacity="0.25" />
            <circle cx="112" cy="62" r="3.5" fill={accentColor} />
            <text x="34" y="38" fill="#cbd5e1" fontSize="8" fontFamily="monospace">TIMELINE · CH. 01</text>
          </svg>
        ) : (
          <svg viewBox="0 0 180 110" className="h-full w-full max-w-[190px] transition-transform duration-300 group-hover:scale-105">
            <rect x="24" y="20" width="58" height="36" rx="4" fill="#18181b" stroke={accentColor} strokeWidth="1.5" />
            <rect x="96" y="20" width="58" height="36" rx="4" fill="#18181b" stroke={secondaryAccent} strokeWidth="1.5" />
            <rect x="24" y="64" width="130" height="24" rx="4" fill="#18181b" stroke="#3f3f46" />
            <rect x="34" y="72" width="60" height="8" rx="4" fill={accentColor} opacity="0.85" />
          </svg>
        )}
      </div>

      <span className="absolute bottom-2.5 right-2.5 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[10px] text-zinc-200 backdrop-blur">
        {aspectRatio}
      </span>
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
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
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
