import type { AgentAdapterDefinition, SupportedAgentId } from "./types";

/**
 * Supported agent installation adapters for the MVP.
 * MVP distribution is honest ZIP download + manual installation; no fake one-click buttons.
 */
export const AGENT_ADAPTERS: Readonly<Record<SupportedAgentId, AgentAdapterDefinition>> = {
  antigravity: {
    id: "antigravity",
    name: "Google Antigravity",
    vendor: "Google",
    summary:
      "Installs as a folder containing SKILL.md plus optional supporting directories inside your workspace or Antigravity skills directory.",
    packageFormat: "ZIP archive containing <skill-slug>/SKILL.md",
    defaultDestination: ".agent/skills/<skill-slug>/ (workspace) or ~/.gemini/antigravity/skills/<skill-slug>/ (global)",
    supportsOneClickInstall: false,
    manualInstallSteps: [
      "Download the versioned skill ZIP package.",
      "Review README.md and any scripts/ files before extracting.",
      "Extract the <skill-slug>/ folder into your project's skills directory or your global Antigravity skills folder.",
      "Confirm SKILL.md sits directly inside the extracted <skill-slug>/ folder.",
      "Start a new agent session and reference the skill by name or task.",
    ],
    troubleshooting: [
      "Ensure the archive was not double-nested (avoid <skill-slug>/<skill-slug>/SKILL.md).",
      "Check the skill's required tools and optional external API keys before running workflows.",
      "Verify you downloaded a version marked compatible with Google Antigravity.",
    ],
    docsNote: "Verify folder path matches your installed Antigravity CLI/IDE version.",
  },
  "claude-code": {
    id: "claude-code",
    name: "Claude Code",
    vendor: "Anthropic",
    summary:
      "Installs as a documented skill/instruction folder with SKILL.md and optional helper prompts or references.",
    packageFormat: "ZIP archive containing <skill-slug>/SKILL.md",
    defaultDestination: ".claude/skills/<skill-slug>/ (project) or ~/.claude/skills/<skill-slug>/ (user)",
    supportsOneClickInstall: false,
    manualInstallSteps: [
      "Download the versioned skill ZIP package.",
      "Inspect README.md, dependencies, and any executable scripts.",
      "Extract the <skill-slug>/ folder into .claude/skills/ or ~/.claude/skills/.",
      "Confirm SKILL.md is present at the root of the extracted skill folder.",
      "Invoke or reference the skill from your Claude Code session.",
    ],
    troubleshooting: [
      "Restart your agent session if newly added skills are not discovered.",
      "Do not auto-run scripts/ files without reviewing their contents first.",
    ],
    docsNote: "Folder conventions may evolve across Claude Code releases.",
  },
  generic: {
    id: "generic",
    name: "Generic Compatible Agent",
    vendor: "Open Format",
    summary:
      "Portable Markdown-first skill package usable by any AI coding agent that accepts folder-based instructions and local files.",
    packageFormat: "Portable ZIP archive with SKILL.md + optional README.md, references/, prompts/, scripts/, assets/, examples/, config/",
    defaultDestination: "Any project directory accessible to your AI agent (for example ./skills/<skill-slug>/)",
    supportsOneClickInstall: false,
    manualInstallSteps: [
      "Download the versioned skill ZIP package.",
      "Review README.md and all included files before use.",
      "Extract the package into a folder your AI agent can read.",
      "Point your agent to SKILL.md and provide your topic, script, footage, or permitted reference material.",
    ],
    troubleshooting: [
      "If your agent ignores subfolders, attach SKILL.md and the specific prompts/ or references/ files you need.",
      "Install any listed CLI/runtime dependencies manually only after reviewing them.",
    ],
    docsNote: "Compatible agents do not share identical auto-loading rules; manual path referencing always works.",
  },
};

export function getAllAgentAdapters(): readonly AgentAdapterDefinition[] {
  return Object.values(AGENT_ADAPTERS);
}

export function getAgentAdapter(id: SupportedAgentId): AgentAdapterDefinition {
  return AGENT_ADAPTERS[id];
}
