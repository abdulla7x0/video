export type TtsProviderId = "piper" | "elevenlabs" | "google-tts" | "openai-tts" | "huggingface";

export interface TtsProviderSpec {
  id: TtsProviderId;
  name: string;
  tier: "local-free" | "free-tier" | "paid";
  summary: string;
  envKeyName: string | null;
  bestFor: string[];
  setupHint: string;
  requiresUserPermissionBeforeFallback: true;
}

/**
 * Multi-provider Audio Manager catalog included inside every downloadable SkillReel package.
 * Rule: Never silently switch providers when a selected provider fails—ask the creator first.
 */
export const TTS_PROVIDERS: readonly TtsProviderSpec[] = [
  {
    id: "piper",
    name: "Piper (Local TTS)",
    tier: "local-free",
    summary: "Offline neural TTS running on the creator's computer with zero hosted API fees.",
    envKeyName: null,
    bestFor: ["Drafts & timing passes", "Zero-budget channels", "Private offline workflows"],
    setupHint: "Install piper-tts and download an ONNX voice model locally.",
    requiresUserPermissionBeforeFallback: true,
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    tier: "paid",
    summary: "Expressive cinematic narration with fine-grained stability, style, and voice cloning controls.",
    envKeyName: "ELEVENLABS_API_KEY",
    bestFor: ["Documentaries", "Character storytelling", "High-retention final masters"],
    setupHint: "Set ELEVENLABS_API_KEY in your local agent environment (never commit or share).",
    requiresUserPermissionBeforeFallback: true,
  },
  {
    id: "google-tts",
    name: "Google Cloud TTS",
    tier: "free-tier",
    summary: "Broad language and voice coverage with Neural2 and Journey voices.",
    envKeyName: "GOOGLE_TTS_API_KEY",
    bestFor: ["Multilingual videos", "Clear educational explainers"],
    setupHint: "Enable Cloud Text-to-Speech API and configure your local credential.",
    requiresUserPermissionBeforeFallback: true,
  },
  {
    id: "openai-tts",
    name: "OpenAI TTS",
    tier: "paid",
    summary: "Fast, natural speech generation via gpt-4o-mini-tts / tts-1-hd models.",
    envKeyName: "OPENAI_API_KEY",
    bestFor: ["Fast narration turnaround", "Clean conversational Shorts"],
    setupHint: "Set OPENAI_API_KEY locally in your agent environment.",
    requiresUserPermissionBeforeFallback: true,
  },
  {
    id: "huggingface",
    name: "Hugging Face Inference",
    tier: "free-tier",
    summary: "Access open-weight community speech models across multiple hosted endpoints.",
    envKeyName: "HF_TOKEN",
    bestFor: ["Experimental open-source voices", "Custom model testing"],
    setupHint: "Set HF_TOKEN locally in your agent environment.",
    requiresUserPermissionBeforeFallback: true,
  },
] as const;

export const AUDIO_MANAGER_RULES = [
  "Support manual provider selection first; recommend providers transparently based on language, tone, and cost.",
  "NEVER silently switch from a failed provider (e.g. ElevenLabs) to another voice/provider without explicit creator permission.",
  "Split narration into short emotional segments and verify every segment file exists before mixing.",
  "Mix three separate stems: (1) Narration (-14 LUFS master target), (2) Licensed/user-supplied Background Music (-24 to -28 LUFS ducked under voice), (3) Scene-matched SFX & Ambience.",
  "Store all provider API keys locally in the creator's agent environment—never inside skill packages or the website.",
] as const;

export function buildAudioProvidersMarkdown(): string {
  const rows = TTS_PROVIDERS.map(
    (p) =>
      `### ${p.name} (${p.tier})\n- **Summary:** ${p.summary}\n- **Local Env Key:** ${p.envKeyName ? `\`${p.envKeyName}\`` : "None (runs locally)"}\n- **Best for:** ${p.bestFor.join(", ")}\n- **Setup:** ${p.setupHint}`,
  ).join("\n\n");

  return `# Multi-Provider AI Audio Manager\n\n## Core Policy\n${AUDIO_MANAGER_RULES.map((r, i) => `${i + 1}. ${r}`).join("\n")}\n\n## Supported TTS Adapters\n\n${rows}\n\n## Automatic Selection Note\nAutomatic selection only inspects *configured, compatible* providers and reports the estimated choice before running. If a provider fails mid-project, **stop and ask the creator** before switching to a different voice.\n`;
}

export const AUDIO_MIX_SCRIPT_SH = `#!/usr/bin/env bash
# SkillReel Reference Audio Mix Script (Review before running — never auto-executed)
# Mixes narration.wav + music.mp3 (ducked under voice) + optional sfx.wav -> master.wav (-14 LUFS)
set -euo pipefail

NARRATION="\${1:-narration.wav}"
MUSIC="\${2:-music.mp3}"
OUT="\${3:-master.wav}"

if [ ! -f "$NARRATION" ]; then
  echo "Missing narration file: $NARRATION" >&2
  exit 1
fi

if [ -f "$MUSIC" ]; then
  ffmpeg -y -i "$NARRATION" -stream_loop -1 -i "$MUSIC" \\
    -filter_complex "[1:a]volume=0.14[bg];[0:a][bg]sidechaincompress=threshold=0.05:ratio=6:attack=20:release=300[ducked];[0:a][ducked]amix=inputs=2:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[out]" \\
    -map "[out]" "$OUT"
else
  ffmpeg -y -i "$NARRATION" -af "loudnorm=I=-14:TP=-1.5:LRA=11" "$OUT"
fi

echo "Exported normalized audio master: $OUT"
`;
