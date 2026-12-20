import type { InitialSkillCategory } from "./types";

/**
 * Initial skill categories matching Section 4 of the platform specification.
 * Seeded into the database in Phase 3; fully manageable by admins thereafter.
 */
export const INITIAL_SKILL_CATEGORIES: readonly InitialSkillCategory[] = [
  {
    slug: "3d-video",
    name: "3D Video",
    description:
      "Workflows for stylized and photorealistic 3D storytelling, explainers, and scene production.",
    sortOrder: 1,
    subtopics: [
      "3D stickman storytelling",
      "Pixelated 3D explainers",
      "Photorealistic 3D explainers",
      "Cinematic 3D scenes",
      "3D documentary production",
      "Character-based 3D storytelling",
    ],
  },
  {
    slug: "documentary",
    name: "Documentary",
    description:
      "Research-driven visual storytelling, investigative pacing, and long-form documentary workflows.",
    sortOrder: 2,
    subtopics: [
      "Cinematic documentary",
      "Investigative documentary",
      "Editorial visual explainers",
      "Long-form documentary workflows",
      "Historical storytelling",
    ],
  },
  {
    slug: "2d-animation",
    name: "2D Animation",
    description:
      "Illustrated explainers, cinematic 2D story shorts, motion graphics, and animated narratives.",
    sortOrder: 3,
    subtopics: [
      "Cinematic 2D story shorts",
      "Motion graphics",
      "Animated storytelling",
      "Illustrated explainers",
    ],
  },
  {
    slug: "social-media",
    name: "Social Media",
    description:
      "Short-form vertical workflows, faceless channels, repurposing pipelines, and talking-head edits.",
    sortOrder: 4,
    subtopics: [
      "YouTube Shorts",
      "TikTok videos",
      "Instagram Reels",
      "Faceless content",
      "Video repurposing",
      "Talking-head editing",
    ],
  },
  {
    slug: "video-editing",
    name: "Video Editing",
    description:
      "Hands-on post-production skills for transcription, cleanup, captions, B-roll planning, and audio.",
    sortOrder: 5,
    subtopics: [
      "Automatic footage transcription",
      "Dead-air and mistake removal",
      "Caption generation",
      "B-roll planning",
      "Motion graphics",
      "Audio cleanup",
      "Editing style workflows",
    ],
  },
  {
    slug: "research-creative-tools",
    name: "Research & Creative Tools",
    description:
      "Pre-production analysis, shot breakdowns, camera language, story development, and quality critique.",
    sortOrder: 6,
    subtopics: [
      "Video reference analysis",
      "Shot-by-shot breakdown",
      "Story development",
      "Topic research",
      "Content anomaly research",
      "Shot direction and camera language",
      "Video quality critique",
    ],
  },
  {
    slug: "technical-skills",
    name: "Technical Skills",
    description:
      "Engineering workflows for Three.js scenes, animation rigs, frame inspection, testing, and export.",
    sortOrder: 7,
    subtopics: [
      "Three.js scene building",
      "Camera and lighting systems",
      "Animation workflows",
      "Frame-by-frame video inspection",
      "Web app testing",
      "Rendering and export workflows",
    ],
  },
] as const;

export function getInitialCategoryBySlug(slug: string): InitialSkillCategory | undefined {
  return INITIAL_SKILL_CATEGORIES.find((cat) => cat.slug === slug);
}
