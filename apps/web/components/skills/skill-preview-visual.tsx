"use client";

import type { SkillDefinition } from "@/lib/skills/types";

export function SkillPreviewVisual({
  skill,
  className = "",
}: {
  skill: SkillDefinition;
  className?: string;
}) {
  const { visualPattern, accentColor, secondaryAccent } = skill;

  return (
    <div
      className={`group relative overflow-hidden bg-zinc-950 ${className}`}
      style={{
        backgroundImage: `radial-gradient(ellipse 80% 70% at 50% 100%, ${accentColor}28, transparent 70%), linear-gradient(160deg, #0b0b0f 0%, #14141b 100%)`,
      }}
    >
      {/* Subtle editorial grid */}
      <div
        className="absolute inset-0 opacity-20 transition-opacity duration-500 group-hover:opacity-35"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      {/* Style-specific crisp vector preview that subtly animates on hover */}
      <div className="relative flex h-full w-full items-center justify-center p-4">
        {visualPattern === "stickman" ? (
          <svg viewBox="0 0 180 110" className="h-full w-full max-w-[180px] transition-transform duration-500 group-hover:scale-105">
            <ellipse cx="90" cy="94" rx="52" ry="8" fill={accentColor} opacity="0.28" />
            <rect x="116" y="42" width="26" height="44" rx="3" fill="#1e293b" stroke={secondaryAccent} strokeWidth="2" />
            <line x1="68" y1="68" x2="68" y2="88" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
            <line x1="68" y1="68" x2="54" y2="88" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
            <line x1="68" y1="45" x2="68" y2="68" stroke="#f8fafc" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="68" y1="52" x2="108" y2="54" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" className="origin-[68px_52px] transition-transform duration-500 group-hover:-rotate-12" />
            <line x1="68" y1="52" x2="48" y2="62" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
            <circle cx="68" cy="30" r="13" fill="#f8fafc" />
            <circle cx="129" cy="32" r="5" fill={accentColor} className="transition-opacity duration-500 group-hover:opacity-100 opacity-75" />
          </svg>
        ) : visualPattern === "vox" ? (
          <svg viewBox="0 0 180 110" className="h-full w-full max-w-[190px] transition-transform duration-500 group-hover:scale-105">
            <rect x="20" y="16" width="140" height="78" rx="4" fill="#f5f1e8" transform="rotate(-2 90 55)" />
            <rect x="34" y="32" width="76" height="10" fill={accentColor} opacity="0.85" className="transition-all duration-500 group-hover:w-[96px]" />
            <rect x="34" y="50" width="22" height="28" fill="#18181b" />
            <rect x="64" y="46" width="22" height="32" fill={secondaryAccent} />
            <rect x="94" y="58" width="22" height="20" fill="#64748b" />
            <circle cx="136" cy="40" r="10" fill="none" stroke={secondaryAccent} strokeWidth="2.5" />
            <circle cx="136" cy="40" r="3" fill={secondaryAccent} />
          </svg>
        ) : visualPattern === "pixel" ? (
          <svg viewBox="0 0 180 110" className="h-full w-full max-w-[180px] transition-transform duration-500 group-hover:-translate-y-1">
            <polygon points="90,22 128,42 90,62 52,42" fill={accentColor} />
            <polygon points="52,42 90,62 90,88 52,68" fill="#4c1d95" />
            <polygon points="128,42 90,62 90,88 128,68" fill={secondaryAccent} />
            <polygon points="124,22 142,32 124,42 106,32" fill="#facc15" className="transition-transform duration-500 group-hover:-translate-y-1.5" />
            <polygon points="48,28 62,36 48,44 34,36" fill="#38bdf8" className="transition-transform duration-500 group-hover:translate-y-1" />
          </svg>
        ) : visualPattern === "fern" ? (
          <svg viewBox="0 0 180 110" className="h-full w-full max-w-[190px] transition-transform duration-500 group-hover:scale-105">
            <rect x="26" y="18" width="128" height="74" rx="2" fill="#0f172a" stroke="#334155" />
            <path d="M26 70 L70 46 L112 62 L154 38 L154 92 L26 92 Z" fill="#1e293b" />
            <line x1="26" y1="28" x2="154" y2="28" stroke="#334155" strokeDasharray="4 4" />
            <circle cx="112" cy="62" r="11" fill={accentColor} opacity="0.22" className="animate-pulse" />
            <circle cx="112" cy="62" r="3.5" fill={accentColor} />
            <text x="34" y="40" fill="#cbd5e1" fontSize="8" fontFamily="monospace">02:14 UTC · SIGNAL LOST</text>
          </svg>
        ) : visualPattern === "captions" ? (
          <div className="flex flex-col items-center gap-2 transition-transform duration-500 group-hover:scale-105">
            <div className="flex gap-1.5">
              {[24, 42, 30, 56, 20, 48, 34, 22].map((h, i) => (
                <div
                  key={i}
                  className="w-2 rounded-full transition-all duration-300"
                  style={{ height: `${h * 0.65}px`, backgroundColor: i === 3 ? accentColor : "#3f3f46" }}
                />
              ))}
            </div>
            <div className="rounded-lg bg-zinc-900/90 px-3 py-1.5 text-center text-xs font-black tracking-wide text-white border border-white/10">
              STOP <span style={{ color: accentColor }}>DEAD</span> AIR
            </div>
          </div>
        ) : visualPattern === "shorts" ? (
          <div className="flex items-center gap-3 transition-transform duration-500 group-hover:scale-105">
            <div className="flex h-24 w-14 flex-col justify-between rounded-xl border-2 border-white/25 bg-zinc-900 p-1.5 shadow-xl">
              <div className="h-1 w-6 rounded-full bg-white/30 mx-auto" />
              <div className="rounded px-1 py-1 text-[8px] font-black text-center text-white" style={{ backgroundColor: accentColor }}>
                HOOK 1.2s
              </div>
              <div className="h-1.5 w-full rounded bg-white/20" />
            </div>
            <div className="space-y-1.5 text-[10px] font-mono text-zinc-300">
              <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> 9:16 Safe Zone</div>
              <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-rose-400" /> Loop Ending</div>
              <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> 2.5s Resets</div>
            </div>
          </div>
        ) : (
          <svg viewBox="0 0 180 110" className="h-full w-full max-w-[190px] transition-transform duration-500 group-hover:scale-105">
            <rect x="24" y="20" width="58" height="36" rx="4" fill="#18181b" stroke={accentColor} strokeWidth="1.5" />
            <rect x="96" y="20" width="58" height="36" rx="4" fill="#18181b" stroke={secondaryAccent} strokeWidth="1.5" />
            <rect x="24" y="64" width="130" height="26" rx="4" fill="#18181b" stroke="#3f3f46" />
            <rect x="34" y="73" width="60" height="8" rx="4" fill={accentColor} opacity="0.8" />
            <circle cx="53" cy="38" r="7" fill={accentColor} opacity="0.6" />
            <polygon points="120,30 135,38 120,46" fill={secondaryAccent} opacity="0.85" />
          </svg>
        )}
      </div>

      {/* Corner aspect badge */}
      <span className="absolute bottom-2.5 right-2.5 rounded bg-black/60 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 backdrop-blur">
        {skill.previewAspect}
      </span>
    </div>
  );
}
