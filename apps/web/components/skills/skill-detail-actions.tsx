"use client";

import { useState } from "react";
import Link from "next/link";
import { Crown, Download, Terminal, Wand2 } from "lucide-react";
import { CopyBox } from "@/components/ui/copy-box";
import { getInstallCommandForAgent } from "@/lib/skills/packager";
import { SITE_CONFIG, type AgentSlug } from "@/lib/site-config";
import type { SkillDefinition } from "@/lib/skills/types";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function SkillDetailActions({
  skill,
  canDownload,
}: {
  skill: SkillDefinition;
  canDownload: boolean;
}) {
  const [agent, setAgent] = useState<AgentSlug>("claude-code");
  const installCmd = getInstallCommandForAgent(skill.slug, agent);

  return (
    <Card className="border-border bg-surface">
      <CardContent className="space-y-4 p-5">
        {/* Ordered clearly: 1. Write a script, 2. Download / Unlock */}
        <Link
          href={`/studio?skill=${skill.slug}`}
          className={buttonVariants({ variant: "accent", size: "lg", className: "w-full active:scale-[0.98]" })}
        >
          <Wand2 className="mr-2 h-4 w-4" />
          Write a script for this style
        </Link>

        {canDownload ? (
          <a
            href={`/api/v1/skills/${skill.slug}/download?agent=${agent}`}
            className={buttonVariants({ variant: "outline", size: "lg", className: "w-full active:scale-[0.98]" })}
          >
            <Download className="mr-2 h-4 w-4" />
            Download skill (.zip · v{skill.version})
          </a>
        ) : (
          <div className="space-y-2.5 rounded-xl border border-pro/35 bg-pro/10 p-3.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-pro">
              <Crown className="h-4 w-4" />
              Pro skill — {SITE_CONFIG.pricing.proMonthlyLabel}/month
            </div>
            <p className="text-muted-foreground leading-relaxed">
              You can write scripts for this style free right now. Unlock Pro to download the complete packaged skill ZIP and all updates.
            </p>
            <Link
              href="/pricing"
              className="inline-flex h-9 w-full items-center justify-center rounded-[10px] bg-pro px-4 text-xs font-semibold text-zinc-950 transition hover:opacity-90 active:scale-[0.98]"
            >
              <Crown className="mr-1.5 h-3.5 w-3.5" />
              Unlock with Pro
            </Link>
          </div>
        )}

        {/* Before you start plain-language box */}
        <div className="rounded-xl border border-border bg-surface-raised p-3.5 text-xs space-y-2">
          <div className="font-semibold text-foreground">Before you start</div>
          <div className="flex justify-between gap-2 text-muted-foreground">
            <span>Difficulty</span>
            <span className="font-medium text-foreground capitalize">{skill.difficulty}</span>
          </div>
          <div className="flex justify-between gap-2 text-muted-foreground">
            <span>Setup time</span>
            <span className="font-medium text-foreground">
              {skill.difficulty === "beginner" ? "~5 min" : skill.difficulty === "intermediate" ? "~10 min" : "~15 min"}
            </span>
          </div>
          <div className="flex justify-between gap-2 text-muted-foreground">
            <span>Tools</span>
            <span className="text-right font-medium text-foreground">{skill.toolsRequired.slice(0, 3).join(", ")}</span>
          </div>
        </div>

        {/* Agent Install Command Copy */}
        <div className="space-y-2 border-t border-border pt-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Terminal className="h-3.5 w-3.5 text-primary" />
            Install command
          </div>
          <div className="flex flex-wrap gap-1">
            {SITE_CONFIG.agents.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAgent(a.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  agent === a.id
                    ? "bg-primary/15 text-primary"
                    : "bg-surface-raised text-muted-foreground hover:text-foreground"
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
          <CopyBox value={installCmd} />
        </div>
      </CardContent>
    </Card>
  );
}
