"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Sparkles, X } from "lucide-react";
import { loadBrowserByokMeta } from "@/lib/byok/browser-vault";

const DISMISS_KEY = "skillreel.onboarding.dismissed";

export function OnboardingChecklist() {
  const [dismissed, setDismissed] = useState(true);
  const [hasAi, setHasAi] = useState(false);
  const [visitedLibrary, setVisitedLibrary] = useState(false);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
      setVisitedLibrary(window.localStorage.getItem("skillreel.step.library") === "1");
    } catch {
      setDismissed(false);
    }
    void loadBrowserByokMeta().then((m) => setHasAi(Boolean(m)));
  }, []);

  if (dismissed) return null;

  const steps = [
    { label: "Pick a video style", href: "/library", done: visitedLibrary },
    { label: "Connect your AI key", href: "/settings/ai", done: hasAi },
    { label: "Write your first script", href: "/studio", done: false },
    { label: "Install your first skill", href: "/install", done: false },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const pct = Math.round((completedCount / steps.length) * 100);
  const r = 14;
  const circ = 2 * Math.PI * r;
  const dash = circ - (pct / 100) * circ;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <svg width="36" height="36" className="-rotate-90" aria-hidden="true">
            <circle cx="18" cy="18" r={r} fill="none" stroke="hsl(var(--border))" strokeWidth="3.5" />
            <circle
              cx="18"
              cy="18"
              r={r}
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={dash}
              className="transition-all duration-500"
            />
          </svg>
          <div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Getting started ({completedCount}/4)
            </div>
            <p className="text-xs text-muted-foreground">Make your first AI-produced video in minutes.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss checklist"
          className="rounded-lg p-1 text-muted-foreground hover:bg-surface-raised hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <Link
            key={s.label}
            href={s.href}
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
              s.done
                ? "border-success/30 bg-success/10 text-success"
                : "border-border bg-surface-raised/60 text-foreground hover:border-primary/40"
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                s.done ? "bg-success text-zinc-950" : "bg-background text-muted-foreground border border-border"
              }`}
            >
              {s.done ? <Check className="h-3 w-3" /> : i + 1}
            </span>
            <span className="truncate">{s.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
