import {
  AUDIO_MANAGER_RULES,
  AUDIO_MIX_SCRIPT_SH,
  TTS_PROVIDERS,
  buildAudioProvidersMarkdown,
} from "@/lib/audio/providers";
import { buildZipArchive } from "@/lib/zip";
import type { AgentSlug } from "@/lib/site-config";
import type { SkillDefinition } from "./types";

/**
 * Generates a real, complete, standards-compliant ZIP archive for any SkillDefinition,
 * including the full multi-stage instructions/ and multi-provider audio/ workflow layout.
 */
export function buildSkillPackageZip(skill: SkillDefinition): Uint8Array {
  const root = skill.slug;

  const readme = `# ${skill.name} (v${skill.version})

> ${skill.tagline}

## Overview
${skill.description}

## Package Structure
\`\`\`text
${root}/
├── SKILL.md
├── README.md
├── manifest.json
├── instructions/   # research, scriptwriting, storyboard, visual, audio, editing
├── audio/          # multi-provider TTS adapters, narration, music, sound-effects
├── prompts/        # reusable script, scene & visual prompt templates
├── config/         # script_template, script_rules, audio-providers.json
├── scripts/        # optional audio-processing FFmpeg reference script (review first)
└── examples/       # sample input & output
\`\`\`

## Quick Install
Extract \`${root}/\` into your AI agent's skills directory:
- **Claude Code:** \`.claude/skills/${root}/\` (project) or \`~/.claude/skills/${root}/\` (global)
- **Antigravity:** \`.agent/skills/${root}/\` (workspace) or \`~/.gemini/antigravity/skills/${root}/\` (global)
- **Cursor:** \`.cursor/rules/${root}/\`
- **Codex:** \`.codex/skills/${root}/\`
- **Generic Agent:** \`./skills/${root}/\`

Confirm \`SKILL.md\` sits directly inside \`${root}/\`.

## External API & BYOK Disclosure
${skill.hasPaidExternalApis ? "⚠️ May use OPTIONAL or REQUIRED paid external APIs:" : "✅ No mandatory paid external APIs:"}
${skill.externalApisNote}

API keys are never included in skill packages. Configure your own keys locally inside your agent environment (e.g., \`ELEVENLABS_API_KEY\`, \`GOOGLE_TTS_API_KEY\`, \`OPENAI_API_KEY\`, \`HF_TOKEN\`) or use local Piper TTS for free.

## Security Notice
Review every file in \`scripts/\` before running it on your machine. Downloaded scripts are never automatically executed.
`;

  const styleAnalysisMd = `# Style Analysis — ${skill.name}

- **Look:** ${skill.styleAnalysis.look}
- **Pacing:** ${skill.styleAnalysis.pacing}
- **Color Palette:** ${skill.styleAnalysis.colorPalette.join(", ")}
- **Typography:** ${skill.styleAnalysis.typography}
- **Camera Language:** ${skill.styleAnalysis.camera}
- **Sound Design:** ${skill.styleAnalysis.sound}
`;

  const researchMd = `# Research & Fact-Checking — ${skill.name}

1. Break the creator's topic into verifiable claims, timeline events, and key visual anchors.
2. Flag uncertain or disputed claims explicitly—never invent dates, statistics, or quotes.
3. Ask the creator for approval on the research brief before running expensive generation steps.
`;

  const storyboardMd = `# Storyboard Workflow — ${skill.name}

1. Map each spoken beat to one concrete visual change (3–6s short-form, 5–10s long-form).
2. Lock recurring character, prop, and palette tokens (${skill.styleAnalysis.colorPalette.join(", ")}).
3. Include shot size, camera movement (${skill.styleAnalysis.camera}), on-screen text, and transition cue.
`;

  const visualMd = `# Visual Production — ${skill.name}

- **Look & Feel:** ${skill.styleAnalysis.look}
- **Typography:** ${skill.styleAnalysis.typography}
- **Tools:** ${skill.toolsRequired.join(", ")}

${skill.toolSetup
  .map((t) => `## ${t.name} (${t.required ? "Required" : "Optional"} · ${t.costNote})\n- ${t.purpose}\n- \`${t.installCommand}\``)
  .join("\n\n")}
`;

  const audioProdMd = `# Audio Production Workflow — ${skill.name}

- **Style Sound Target:** ${skill.styleAnalysis.sound}
- Split narration into short expressive segments with delivery instructions per scene.
- Confirm every generated segment exists and has zero clipping before assembly.
- Combine 3 stems: Narration (-14 LUFS), Background Music (ducked under voice), and Scene SFX/Ambience.
- See \`audio/providers.md\` for Piper (local), ElevenLabs, Google TTS, OpenAI TTS, and Hugging Face adapters.
`;

  const narrationMd = `# Narration Segment Spec — ${skill.name}

For each scene, generate an individual audio segment with metadata:
\`\`\`json
{
  "segment": 1,
  "text": "Exact spoken line",
  "delivery": "Match tone: ${skill.styleAnalysis.sound}",
  "provider": "piper | elevenlabs | google-tts | openai-tts | huggingface"
}
\`\`\`
If the creator's chosen provider fails, **stop and ask permission** before switching providers.
`;

  const musicMd = `# Background Music — ${skill.name}

Use **licensed music libraries**, **creator-uploaded tracks**, or **compatible music-generation APIs**.
- Keep music under narration around -24 to -28 LUFS using sidechain ducking (see \`scripts/audio-processing/mix_audio.sh\`).
- Drop music briefly before key reveals or chapter transitions.
`;

  const sfxMd = `# Sound Effects & Ambience — ${skill.name}

Layer subtle scene-appropriate sounds only (never clutter voice intelligibility):
- Transitions: soft whoosh, tape click, paper turn, or gentle riser.
- Environment ambience: match the exact visual setting (room tone, ocean wind, city hum).
- Impacts: align within ±40ms of the matching visual cut.
`;

  const editingRulesMd = `# Animation & Editing Rules — ${skill.name}

${skill.editingRules.map((rule, idx) => `${idx + 1}. ${rule}`).join("\n")}

## Quality Checklist (Pass Before Delivery)
${skill.qualityChecklist.map((item) => `- [ ] ${item}`).join("\n")}
`;

  const promptsMd = `# Prompt Templates — ${skill.name}

## Script Prompt
${skill.promptTemplates.scriptPrompt}

## Scene Breakdown Prompt
${skill.promptTemplates.scenePrompt}

## Visual Generation Prompt
${skill.promptTemplates.visualPrompt}
`;

  const exampleMd = `# Example Input & Output — ${skill.name}

## Example Input
${skill.exampleInput}

## Example Output
${skill.exampleOutput}
`;

  const manifestJson = JSON.stringify(
    {
      slug: skill.slug,
      name: skill.name,
      version: skill.version,
      category: skill.categorySlug,
      difficulty: skill.difficulty,
      isPremium: skill.isPremium,
      compatibleAgents: skill.compatibleAgents,
      hasPaidExternalApis: skill.hasPaidExternalApis,
      externalApisNote: skill.externalApisNote,
      entryFile: "SKILL.md",
      audioProviders: TTS_PROVIDERS.map((p) => p.id),
      containsReferenceScripts: true,
    },
    null,
    2,
  );

  const audioConfigJson = JSON.stringify(
    {
      defaultMode: "manual",
      neverSwitchSilentlyOnFailure: true,
      targetLoudnessLufs: -14,
      rules: AUDIO_MANAGER_RULES,
      providers: TTS_PROVIDERS,
    },
    null,
    2,
  );

  return buildZipArchive([
    { path: `${root}/SKILL.md`, content: skill.skillMd },
    { path: `${root}/README.md`, content: readme },
    { path: `${root}/manifest.json`, content: manifestJson },
    { path: `${root}/instructions/research.md`, content: researchMd },
    { path: `${root}/instructions/scriptwriting.md`, content: skill.scriptRules },
    { path: `${root}/instructions/storyboard.md`, content: storyboardMd },
    { path: `${root}/instructions/visual-production.md`, content: visualMd },
    { path: `${root}/instructions/audio-production.md`, content: audioProdMd },
    { path: `${root}/instructions/editing.md`, content: editingRulesMd },
    { path: `${root}/instructions/style-analysis.md`, content: styleAnalysisMd },
    { path: `${root}/audio/providers.md`, content: buildAudioProvidersMarkdown() },
    { path: `${root}/audio/narration.md`, content: narrationMd },
    { path: `${root}/audio/music.md`, content: musicMd },
    { path: `${root}/audio/sound-effects.md`, content: sfxMd },
    { path: `${root}/prompts/templates.md`, content: promptsMd },
    { path: `${root}/config/script_template.md`, content: skill.scriptTemplate },
    { path: `${root}/config/script_rules.md`, content: skill.scriptRules },
    { path: `${root}/config/audio-providers.json`, content: audioConfigJson },
    { path: `${root}/scripts/audio-processing/mix_audio.sh`, content: AUDIO_MIX_SCRIPT_SH },
    { path: `${root}/examples/example.md`, content: exampleMd },
  ]);
}

export function getInstallCommandForAgent(slug: string, agent: AgentSlug): string {
  switch (agent) {
    case "claude-code":
      return `mkdir -p .claude/skills && unzip -o ~/Downloads/${slug}.zip -d .claude/skills/`;
    case "antigravity":
      return `mkdir -p .agent/skills && unzip -o ~/Downloads/${slug}.zip -d .agent/skills/`;
    case "cursor":
      return `mkdir -p .cursor/rules && unzip -o ~/Downloads/${slug}.zip -d .cursor/rules/`;
    case "codex":
      return `mkdir -p .codex/skills && unzip -o ~/Downloads/${slug}.zip -d .codex/skills/`;
    case "generic":
    default:
      return `mkdir -p ./skills && unzip -o ~/Downloads/${slug}.zip -d ./skills/`;
  }
}
