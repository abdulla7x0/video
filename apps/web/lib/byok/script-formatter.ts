import type { GeneratedScriptDocument, ScriptScene, SkillDefinition } from "@/lib/skills/types";

export const TARGET_LENGTH_NOTES: Record<GeneratedScriptDocument["targetLength"], string> = {
  "30s": "Target ~30 seconds (~75–90 spoken words across 6–8 rapid scenes).",
  "60s": "Target ~60 seconds (~150–175 spoken words across 9–12 scenes).",
  "3min": "Target ~3 minutes (~430–490 spoken words across 18–24 scenes).",
  "8min": "Target ~8 minutes (~1,150–1,300 spoken words across 28–38 scenes).",
};

export function buildScriptSystemPrompt(skill: SkillDefinition): string {
  return [
    `You are SkillReel Script Studio, an expert video writer specializing in the "${skill.name}" style.`,
    "",
    "### STYLE-SPECIFIC RULES (MUST FOLLOW STRICTLY)",
    skill.scriptRules,
    "",
    "### REQUIRED OUTPUT FORMAT",
    skill.scriptTemplate,
    "",
    "Output ONLY the JSON object inside a ```json fenced code block (no preamble or postscript).",
  ].join("\n");
}

export function buildScriptUserPrompt(input: {
  topic: string;
  targetLength: GeneratedScriptDocument["targetLength"];
  tone: string;
  language: string;
  audience: string;
  referenceNotes?: string;
}): string {
  return [
    `Topic / Idea: ${input.topic}`,
    `Length: ${input.targetLength} — ${TARGET_LENGTH_NOTES[input.targetLength]}`,
    `Tone: ${input.tone}`,
    `Language: ${input.language}`,
    `Target Audience: ${input.audience || "General YouTube/social viewers"}`,
    input.referenceNotes?.trim() ? `Reference Notes:\n${input.referenceNotes.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function parseScriptJsonOutput(rawText: string): {
  title: string;
  hook: string;
  cta: string;
  scenes: ScriptScene[];
} | null {
  const fence = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fence?.[1] ?? rawText).trim();
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace <= firstBrace) return null;

  try {
    const parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as {
      title?: unknown;
      hook?: unknown;
      cta?: unknown;
      scenes?: Array<Record<string, unknown>>;
    };

    const scenes: ScriptScene[] = (Array.isArray(parsed.scenes) ? parsed.scenes : []).map(
      (s, idx) => ({
        id: `scene-${idx + 1}-${Math.random().toString(36).slice(2, 7)}`,
        sceneNumber: typeof s.sceneNumber === "number" ? s.sceneNumber : idx + 1,
        durationSec: typeof s.durationSec === "number" && s.durationSec > 0 ? s.durationSec : 5,
        narration: String(s.narration ?? ""),
        onScreenText: String(s.onScreenText ?? ""),
        visualDescription: String(s.visualDescription ?? ""),
        cameraNotes: String(s.cameraNotes ?? ""),
        sfxMusic: String(s.sfxMusic ?? ""),
      }),
    );

    if (scenes.length === 0) return null;

    return {
      title: String(parsed.title ?? "Untitled Video Script"),
      hook: String(parsed.hook ?? scenes[0]?.narration ?? ""),
      cta: String(parsed.cta ?? ""),
      scenes,
    };
  } catch {
    return null;
  }
}

export function scriptDocToMarkdown(doc: {
  title: string;
  skillName: string;
  targetLength: string;
  tone: string;
  language: string;
  hook: string;
  scenes: ScriptScene[];
  cta: string;
}): string {
  const lines: string[] = [
    `# ${doc.title}`,
    "",
    `- **Style Skill:** ${doc.skillName}`,
    `- **Target Length:** ${doc.targetLength}`,
    `- **Tone:** ${doc.tone}`,
    `- **Language:** ${doc.language}`,
    "",
    `## Hook`,
    doc.hook,
    "",
    `## Scenes`,
    "",
  ];

  let elapsed = 0;
  doc.scenes.forEach((s, i) => {
    const start = elapsed;
    elapsed += s.durationSec;
    lines.push(`### Scene ${i + 1} (${start}s – ${elapsed}s · ${s.durationSec}s)`);
    lines.push(`- **Narration:** ${s.narration}`);
    if (s.onScreenText) lines.push(`- **On-Screen Text:** ${s.onScreenText}`);
    if (s.visualDescription) lines.push(`- **Visual:** ${s.visualDescription}`);
    if (s.cameraNotes) lines.push(`- **Camera / Motion:** ${s.cameraNotes}`);
    if (s.sfxMusic) lines.push(`- **SFX / Music:** ${s.sfxMusic}`);
    lines.push("");
  });

  if (doc.cta) {
    lines.push("## Closing CTA", doc.cta, "");
  }

  return lines.join("\n");
}

export function scriptDocToPlainText(doc: {
  title: string;
  hook: string;
  scenes: ScriptScene[];
  cta: string;
}): string {
  const body = doc.scenes
    .map((s, i) => `[Scene ${i + 1} · ${s.durationSec}s]\n${s.narration}`)
    .join("\n\n");
  return `${doc.title}\n\nHOOK: ${doc.hook}\n\n${body}\n\nCTA: ${doc.cta}`.trim();
}

export function scriptDocToAgentPrompt(doc: {
  title: string;
  skillName: string;
  skillSlug: string;
  targetLength: string;
  tone: string;
  language: string;
  hook: string;
  scenes: ScriptScene[];
  cta: string;
}): string {
  return [
    `Use the "${doc.skillName}" skill (${doc.skillSlug}) to produce this video end to end.`,
    "Follow its SKILL.md workflow, style rules, editing rules, and pass its quality checklist before delivering.",
    "",
    scriptDocToMarkdown(doc),
  ].join("\n");
}
