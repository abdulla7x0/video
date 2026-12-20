"use client";

import { useState } from "react";
import { CheckCircle2, FileCode2, ListChecks, Palette, Sparkles, Wrench } from "lucide-react";
import type { SkillDefinition } from "@/lib/skills/types";
import { Card, CardContent } from "@/components/ui/card";

const TABS = [
  { id: "skill", label: "SKILL.md", icon: FileCode2 },
  { id: "style", label: "Style Analysis", icon: Palette },
  { id: "prompts", label: "Prompts", icon: Sparkles },
  { id: "tools", label: "Tools & Setup", icon: Wrench },
  { id: "rules", label: "Rules & Checklist", icon: ListChecks },
  { id: "script", label: "Script Template", icon: FileCode2 },
] as const;

export function SkillDetailTabs({ skill }: { skill: SkillDefinition }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("skill");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? "bg-primary/15 text-primary border border-primary/30"
                  : "text-muted-foreground hover:bg-surface hover:text-foreground border border-transparent"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          {tab === "skill" ? (
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-foreground">
              {skill.skillMd}
            </pre>
          ) : null}

          {tab === "style" ? (
            <div className="space-y-4 text-sm">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Visual Look</h4>
                <p className="mt-1 text-foreground">{skill.styleAnalysis.look}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pacing</h4>
                  <p className="mt-1 text-foreground">{skill.styleAnalysis.pacing}</p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Typography</h4>
                  <p className="mt-1 text-foreground">{skill.styleAnalysis.typography}</p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Camera Language</h4>
                  <p className="mt-1 text-foreground">{skill.styleAnalysis.camera}</p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sound Design</h4>
                  <p className="mt-1 text-foreground">{skill.styleAnalysis.sound}</p>
                </div>
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Color Palette</h4>
                <div className="flex flex-wrap gap-2">
                  {skill.styleAnalysis.colorPalette.map((hex) => (
                    <div key={hex} className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-1.5 font-mono text-xs">
                      <span className="h-4 w-4 rounded border border-white/20" style={{ backgroundColor: hex }} />
                      {hex}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {tab === "prompts" ? (
            <div className="space-y-4 text-xs">
              <div>
                <h4 className="font-semibold text-foreground mb-1">Script Prompt Template</h4>
                <div className="rounded-lg border border-border bg-background p-3 font-mono text-muted-foreground">{skill.promptTemplates.scriptPrompt}</div>
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-1">Scene Prompt Template</h4>
                <div className="rounded-lg border border-border bg-background p-3 font-mono text-muted-foreground">{skill.promptTemplates.scenePrompt}</div>
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-1">Visual Prompt Template</h4>
                <div className="rounded-lg border border-border bg-background p-3 font-mono text-muted-foreground">{skill.promptTemplates.visualPrompt}</div>
              </div>
              <div className="border-t border-border pt-4">
                <h4 className="font-semibold text-foreground mb-1">Example Input</h4>
                <p className="text-muted-foreground">{skill.exampleInput}</p>
                <h4 className="font-semibold text-foreground mt-3 mb-1">Example Output</h4>
                <p className="text-muted-foreground">{skill.exampleOutput}</p>
              </div>
            </div>
          ) : null}

          {tab === "tools" ? (
            <div className="space-y-3">
              {skill.toolSetup.map((tool) => (
                <div key={tool.name} className="rounded-xl border border-border bg-surface/50 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-foreground text-sm">{tool.name}</span>
                    <span className="rounded-full bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground border border-border">
                      {tool.required ? "Required" : "Optional"} · {tool.costNote}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">{tool.purpose}</p>
                  <code className="mt-2 block rounded-md bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground border border-border">
                    {tool.installCommand}
                  </code>
                </div>
              ))}
            </div>
          ) : null}

          {tab === "rules" ? (
            <div className="space-y-6 text-sm">
              <div>
                <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Animation &amp; Editing Rules</h4>
                <ul className="space-y-2">
                  {skill.editingRules.map((rule) => (
                    <li key={rule} className="flex items-start gap-2 text-foreground">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quality Checklist (Must Pass Before Delivery)</h4>
                <ul className="space-y-2">
                  {skill.qualityChecklist.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-muted-foreground">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Included Asset Checklist</h4>
                <ul className="grid gap-2 sm:grid-cols-2 text-xs text-muted-foreground">
                  {skill.assetChecklist.map((asset) => (
                    <li key={asset} className="rounded-lg border border-border bg-surface/50 px-3 py-2">{asset}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}

          {tab === "script" ? (
            <div className="space-y-4">
              <div>
                <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">script_rules (injected into Script Studio system prompt)</h4>
                <pre className="whitespace-pre-wrap rounded-lg border border-border bg-background p-3.5 font-mono text-xs text-foreground">
                  {skill.scriptRules}
                </pre>
              </div>
              <div>
                <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">script_template (expected output schema)</h4>
                <pre className="whitespace-pre-wrap rounded-lg border border-border bg-background p-3.5 font-mono text-xs text-foreground">
                  {skill.scriptTemplate}
                </pre>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
