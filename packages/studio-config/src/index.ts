import type {
  AspectRatio,
  DurationOptionSeconds,
  Resolution,
  StudioSlug,
} from "@ai-video-studio/shared-types";

export interface StudioDefinition {
  slug: StudioSlug;
  order: number;
  name: string;
  tagline: string;
  description: string;
  highlights: string[];
  releaseTarget: "mvp" | "expansion";
  /** Must remain false until end-to-end generation passes real integration testing. */
  operational: boolean;
  defaultSettings: {
    durationSeconds: DurationOptionSeconds;
    aspectRatio: AspectRatio;
    resolution: Resolution;
  };
  productionGuidelines: {
    visualIdentity: string;
    cameraStyle: string;
    narrationTone: string;
  };
}

export const STUDIOS: readonly StudioDefinition[] = [
  {
    slug: "stickman",
    order: 1,
    name: "Stickman Studio",
    tagline: "2D characters in cinematic 3D environments",
    description:
      "Expressive minimalist 2D stick-figure characters placed inside richly lit 3D worlds with dynamic camera moves and story-driven pacing.",
    highlights: [
      "2D characters in 3D environments",
      "Expressive character movement",
      "Cinematic camera movement",
      "Story-based scenes",
    ],
    releaseTarget: "mvp",
    operational: false,
    defaultSettings: { durationSeconds: 60, aspectRatio: "9:16", resolution: "720p" },
    productionGuidelines: {
      visualIdentity: "Clean minimalist 2D linework character silhouettes integrated into atmospheric 3D sets.",
      cameraStyle: "Smooth dollies, parallax reveals, and clear framing for fast visual storytelling.",
      narrationTone: "Clear, engaging, slightly witty explainer delivery.",
    },
  },
  {
    slug: "documentary",
    order: 2,
    name: "Documentary Studio",
    tagline: "Research-backed explainers with cinematic 3D visuals",
    description:
      "Structured, well-researched scripts paired with cinematic 3D scenes, data visualizations, and authoritative narration.",
    highlights: [
      "Research-backed scripts",
      "Cinematic 3D scenes",
      "Data visualizations",
      "Professional narration",
    ],
    releaseTarget: "mvp",
    operational: false,
    defaultSettings: { durationSeconds: 60, aspectRatio: "16:9", resolution: "720p" },
    productionGuidelines: {
      visualIdentity: "High-contrast documentary framing, grounded lighting, and crisp visual diagrams.",
      cameraStyle: "Measured establishing shots, slow push-ins, and deliberate visual transitions.",
      narrationTone: "Authoritative, curious, and concise documentary narration.",
    },
  },
  {
    slug: "pixel-3d",
    order: 3,
    name: "Pixel 3D Studio",
    tagline: "Voxel worlds and music-synchronized explanations",
    description:
      "Stylized voxel environments and pixelated characters built for crisp visual explainers edited in sync with music.",
    highlights: [
      "Voxel environments",
      "Pixelated characters",
      "Animated explanations",
      "Music-synchronized editing",
    ],
    releaseTarget: "expansion",
    operational: false,
    defaultSettings: { durationSeconds: 60, aspectRatio: "9:16", resolution: "720p" },
    productionGuidelines: {
      visualIdentity: "Crisp isometric and perspective voxel geometry with vibrant cohesive palettes.",
      cameraStyle: "Clean pans, rhythmic zooms, and beat-aligned scene cuts.",
      narrationTone: "Energetic, crisp, approachable explainer voice.",
    },
  },
  {
    slug: "roblox-story",
    order: 4,
    name: "Roblox Story Studio",
    tagline: "Blocky 3D character storytelling",
    description:
      "Original blocky 3D character stories set in consistent environments with expressive motion and clear narrative beats.",
    highlights: [
      "Original blocky 3D characters",
      "Story-based animations",
      "Consistent environments",
      "Character movement",
    ],
    releaseTarget: "expansion",
    operational: false,
    defaultSettings: { durationSeconds: 60, aspectRatio: "9:16", resolution: "720p" },
    productionGuidelines: {
      visualIdentity: "Original stylized blocky toy-like 3D characters without copying protected IP or assets.",
      cameraStyle: "Over-the-shoulder dialogue framing, reaction close-ups, and playful action shots.",
      narrationTone: "Dramatic, playful, fast-moving storytelling.",
    },
  },
  {
    slug: "photorealistic-3d",
    order: 5,
    name: "Photorealistic 3D Studio",
    tagline: "Realistic renders for science and product storytelling",
    description:
      "Physically inspired 3D environments, scientific visualizations, and object animations rendered with cinematic lighting.",
    highlights: [
      "Realistic 3D environments",
      "Scientific visualizations",
      "Product and object animations",
      "Cinematic rendering",
    ],
    releaseTarget: "expansion",
    operational: false,
    defaultSettings: { durationSeconds: 60, aspectRatio: "16:9", resolution: "1080p" },
    productionGuidelines: {
      visualIdentity: "Physically based materials, volumetric lighting, and crisp depth of field.",
      cameraStyle: "Precision macro orbits, slow tracking shots, and studio lighting sweeps.",
      narrationTone: "Calm, precise, high-production-value narrator.",
    },
  },
  {
    slug: "cinematic-documentary",
    order: 6,
    name: "Cinematic Documentary Studio",
    tagline: "Long-form historical and dramatic storytelling",
    description:
      "Atmospheric historical recreations and realistic multi-scene sequences built with strong continuity for longer stories.",
    highlights: [
      "Long-form storytelling",
      "Historical scenes",
      "Realistic environments",
      "Multi-scene continuity",
    ],
    releaseTarget: "expansion",
    operational: false,
    defaultSettings: { durationSeconds: 90, aspectRatio: "16:9", resolution: "1080p" },
    productionGuidelines: {
      visualIdentity: "Feature-style film color grading, period-appropriate textures, and atmospheric lighting.",
      cameraStyle: "Wide cinematic establishing shots, steady tracking motion, and deliberate pacing.",
      narrationTone: "Measured, immersive, dramatic historical narration.",
    },
  },
  {
    slug: "2d-animation",
    order: 7,
    name: "2D Animation Studio",
    tagline: "Illustrated characters with consistent animated worlds",
    description:
      "Cohesive 2D illustrated characters, storyboarded scenes, and animated backgrounds designed for original storytelling.",
    highlights: [
      "2D animated characters",
      "Storyboard generation",
      "Character consistency",
      "Animated backgrounds",
    ],
    releaseTarget: "expansion",
    operational: false,
    defaultSettings: { durationSeconds: 60, aspectRatio: "16:9", resolution: "720p" },
    productionGuidelines: {
      visualIdentity: "Cohesive hand-illustrated 2D character sheets and layered painted backgrounds.",
      cameraStyle: "Classic storyboarding framing, multiplane parallax, and clean match cuts.",
      narrationTone: "Warm, expressive narrative delivery.",
    },
  },
] as const;

export function getStudioBySlug(slug: StudioSlug): StudioDefinition | undefined {
  return STUDIOS.find((studio) => studio.slug === slug);
}

export function getAllStudios(): readonly StudioDefinition[] {
  return STUDIOS;
}
