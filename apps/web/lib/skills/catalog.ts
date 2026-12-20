import { FREE_STARTER_SKILLS } from "./catalog-free";
import { PRO_LIBRARY_SKILLS } from "./catalog-pro";
import type { SkillDefinition, SkillDifficulty, SkillPackDefinition } from "./types";

export const ALL_SKILLS: readonly SkillDefinition[] = [
  ...FREE_STARTER_SKILLS,
  ...PRO_LIBRARY_SKILLS,
];

export const SKILL_PACKS: readonly SkillPackDefinition[] = [
  {
    slug: "faceless-channel-pack",
    name: "Full Faceless YouTube Channel Pack",
    tagline: "Everything needed to launch and ship a faceless channel end to end.",
    description:
      "One-time bundle combining our highest-performing storytelling, documentary, Shorts, and auto-editing skills plus bonus hook sheets and batch rendering presets.",
    priceCents: 1900,
    priceLabel: "$19",
    includedSkillSlugs: [
      "3d-stickman",
      "vox-style-documentary",
      "fern-style-documentary",
      "faceless-youtube-shorts",
      "auto-captions-and-editing",
    ],
    highlights: [
      "Lifetime access to all 5 bundled skill packages + v1.x updates",
      "Includes bonus 50-hook swipe file & batch CSV runner",
      "Works in Claude Code, Antigravity, Cursor, Codex, and generic agents",
      "7-day no-questions-asked refund policy",
    ],
  },
];

export const SKILL_CATEGORIES = [
  { slug: "3d-video", name: "3D Video", description: "Stylized and photorealistic 3D storytelling." },
  { slug: "documentary", name: "Documentary", description: "Visual explainers and moody investigative docs." },
  { slug: "2d-animation", name: "2D Animation", description: "Illustrated shorts and parallax worlds." },
  { slug: "social-media", name: "Social Media", description: "High-retention Shorts, TikToks, and Reels." },
  { slug: "video-editing", name: "Video Editing", description: "Transcription, cuts, audio, and captions." },
  { slug: "research-creative-tools", name: "Research & Creative Tools", description: "Reference teardowns and storyboards." },
  { slug: "technical-skills", name: "Technical Skills", description: "Three.js, Blender, and render pipelines." },
] as const;

export function getAllSkills(): readonly SkillDefinition[] {
  return ALL_SKILLS;
}

export function getFeaturedSkills(): SkillDefinition[] {
  return ALL_SKILLS.filter((s) => s.isFeatured);
}

export function getFreeSkills(): SkillDefinition[] {
  return ALL_SKILLS.filter((s) => !s.isPremium);
}

export function getSkillBySlug(slug: string): SkillDefinition | undefined {
  return ALL_SKILLS.find((s) => s.slug === slug);
}

export function getPackBySlug(slug: string): SkillPackDefinition | undefined {
  return SKILL_PACKS.find((p) => p.slug === slug);
}

export function filterSkills(params: {
  q?: string;
  category?: string;
  difficulty?: SkillDifficulty | "all";
  tier?: "all" | "free" | "pro";
  tool?: string;
  agent?: string;
  sort?: "popular" | "new" | "top_rated";
}): SkillDefinition[] {
  const q = params.q?.trim().toLowerCase() ?? "";
  const category = params.category && params.category !== "all" ? params.category : "";
  const difficulty = params.difficulty && params.difficulty !== "all" ? params.difficulty : "";
  const tier = params.tier ?? "all";
  const tool = params.tool?.trim().toLowerCase() ?? "";
  const agent = params.agent && params.agent !== "all" ? params.agent : "";

  const filtered = ALL_SKILLS.filter((skill) => {
    if (q) {
      const hay = `${skill.name} ${skill.tagline} ${skill.description} ${skill.tags.join(" ")} ${skill.toolsRequired.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (category && skill.categorySlug !== category) return false;
    if (difficulty && skill.difficulty !== difficulty) return false;
    if (tier === "free" && skill.isPremium) return false;
    if (tier === "pro" && !skill.isPremium) return false;
    if (tool && !skill.toolsRequired.some((t) => t.toLowerCase().includes(tool))) return false;
    if (agent && !skill.compatibleAgents.includes(agent)) return false;
    return true;
  });

  const sorted = [...filtered];
  if (params.sort === "new") {
    sorted.sort((a, b) => (b.versions[0]?.date ?? "").localeCompare(a.versions[0]?.date ?? ""));
  } else if (params.sort === "top_rated") {
    sorted.sort((a, b) => b.ratingAvg - a.ratingAvg || (a.isPremium ? 1 : -1));
  } else {
    sorted.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || b.downloadsCount - a.downloadsCount);
  }
  return sorted;
}

export function getAllToolNames(): string[] {
  const set = new Set<string>();
  for (const skill of ALL_SKILLS) {
    for (const tool of skill.toolsRequired) {
      const short = tool.split(/[/+]/)[0]?.trim();
      if (short) set.add(short);
    }
  }
  return Array.from(set).sort();
}
