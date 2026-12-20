"use client";

import { useState } from "react";
import { Check, HelpCircle, Play, Terminal, ThumbsUp } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { CopyBox } from "@/components/ui/copy-box";
import { useToast } from "@/components/ui/toast";
import { Card, CardContent } from "@/components/ui/card";

const GUIDES = [
  {
    id: "claude-code",
    label: "Claude Code",
    path: ".claude/skills/<skill-slug>/ (or ~/.claude/skills/<skill-slug>/)",
    command: "mkdir -p .claude/skills && unzip -o ~/Downloads/3d-stickman.zip -d .claude/skills/",
    steps: [
      "Download the skill ZIP from the SkillReel Library.",
      "Review README.md inside the folder before using it.",
      "Run the copy-paste unzip command above into .claude/skills/.",
      "Confirm SKILL.md sits directly inside .claude/skills/<skill-slug>/SKILL.md.",
      "Open Claude Code, paste your Script Studio prompt, and let it build.",
    ],
  },
  {
    id: "antigravity",
    label: "Antigravity",
    path: ".agent/skills/<skill-slug>/ (or ~/.gemini/antigravity/skills/<skill-slug>/)",
    command: "mkdir -p .agent/skills && unzip -o ~/Downloads/3d-stickman.zip -d .agent/skills/",
    steps: [
      "Download the skill ZIP package.",
      "Extract it into your project's .agent/skills/ directory.",
      "Check that SKILL.md is at the root of the skill folder (avoid double-nested folders).",
      "Reference the skill in your Antigravity session with your script.",
    ],
  },
  {
    id: "cursor",
    label: "Cursor",
    path: ".cursor/rules/<skill-slug>/",
    command: "mkdir -p .cursor/rules && unzip -o ~/Downloads/3d-stickman.zip -d .cursor/rules/",
    steps: [
      "Unzip the skill into .cursor/rules/ inside your video project.",
      "Open Agent/Composer mode and attach @SKILL.md.",
      "Paste your script from Script Studio and follow the tool setup checklist.",
    ],
  },
  {
    id: "codex",
    label: "Codex",
    path: ".codex/skills/<skill-slug>/",
    command: "mkdir -p .codex/skills && unzip -o ~/Downloads/3d-stickman.zip -d .codex/skills/",
    steps: [
      "Extract the skill ZIP into .codex/skills/ in your project root.",
      "Ask Codex to read SKILL.md and follow the workflow step by step.",
      "Check the final output against the skill's quality checklist.",
    ],
  },
  {
    id: "generic",
    label: "Any Agent",
    path: "./skills/<skill-slug>/",
    command: "mkdir -p ./skills && unzip -o ~/Downloads/3d-stickman.zip -d ./skills/",
    steps: [
      "Unzip into any folder your AI coding agent can read.",
      "Point your agent at SKILL.md and attach references/ as needed.",
      "Paste your script from Script Studio and provide your local assets.",
    ],
  },
] as const;

export default function InstallGuidesPage() {
  const [active, setActive] = useState<(typeof GUIDES)[number]["id"]>("claude-code");
  const [feedback, setFeedback] = useState<"worked" | "stuck" | null>(null);
  const { showToast } = useToast();
  const guide = GUIDES.find((g) => g.id === active) ?? GUIDES[0]!;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-12 sm:px-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
            How to install a skill
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Simple step-by-step setup—no auto-running scripts, full control on your computer.
          </p>
        </div>

        {/* 60-second walkthrough slot */}
        <Card className="bg-surface">
          <CardContent className="flex items-center justify-between gap-4 p-5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Play className="h-3.5 w-3.5" /> New here? 60-second walkthrough
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Watch how a downloaded skill ZIP drops into your AI agent (video slot ready for your recording).
              </p>
            </div>
            <div className="hidden h-14 w-24 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-raised sm:flex">
              <Play className="h-5 w-5 text-primary/70" />
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2">
          {GUIDES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setActive(g.id);
                setFeedback(null);
              }}
              className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
                active === g.id
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <Card>
          <CardContent className="space-y-6 p-6">
            <div>
              <div className="flex items-center gap-2 text-lg font-bold text-foreground">
                <Terminal className="h-5 w-5 text-primary" />
                {guide.label} Setup
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Destination: <code className="text-foreground">{guide.path}</code>
              </p>
            </div>

            <CopyBox value={guide.command} label="Copy & run in terminal (macOS / Linux / WSL)" />

            <ol className="space-y-3 text-sm text-foreground">
              {guide.steps.map((step, i) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-xs font-bold text-primary">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>

            {/* It worked / I'm stuck feedback */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs">
              <span className="text-muted-foreground">Did this guide get you set up?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFeedback("worked");
                    showToast("Awesome! Happy creating.");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition ${
                    feedback === "worked"
                      ? "border-success/40 bg-success/10 text-success"
                      : "border-border bg-surface-raised text-foreground hover:border-success/40"
                  }`}
                >
                  {feedback === "worked" ? <Check className="h-3.5 w-3.5" /> : <ThumbsUp className="h-3.5 w-3.5" />}
                  It worked
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFeedback("stuck");
                    showToast("Tip: avoid double-nested folders and restart your agent.", "info");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition ${
                    feedback === "stuck"
                      ? "border-warning/40 bg-warning/10 text-warning"
                      : "border-border bg-surface-raised text-foreground hover:border-warning/40"
                  }`}
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  I&apos;m stuck
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
