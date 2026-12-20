export type LaunchVideoFormat = "short_form" | "long_form";
export type LaunchAccessLevel = "free" | "premium";

export interface LaunchSkill {
  id: string;
  slug: string;
  title: string;
  category: string;
  categorySlug: string;
  format: LaunchVideoFormat;
  aspectRatio: "9:16" | "16:9";
  supportedDurations: string[];
  accessLevel: LaunchAccessLevel;
  version: string;
  tagline: string;
  description: string;
  requiredCapabilities: string[];
  recommendedProviders: string[];
  externalCostNote: string;
  accentColor: string;
  secondaryAccent: string;
  demoVideoUrl?: string;
  demoPosterUrl?: string;
  visualPattern: "stickman" | "vox" | "pixel" | "fern" | "captions" | "shorts" | "storyboard";
  deliverables: string[];
  packageFiles: string[];
  workflowSteps: string[];
  examplePrompt: string;
  isConceptPreview: true;
}

/**
 * The 10 original skill concepts from Section 6 of the finalized specification.
 * Clearly marked `isConceptPreview: true` — no fake user counts, downloads, or ratings.
 */
export const LAUNCH_SKILLS: readonly LaunchSkill[] = [
  {
    id: "ls-stickman-explainer",
    slug: "stickman-explainer",
    title: "Stickman Explainer",
    category: "3D animation",
    categorySlug: "3d-animation",
    format: "short_form",
    aspectRatio: "9:16",
    supportedDurations: ["30s", "60s", "90s"],
    accessLevel: "free",
    version: "1.0.0",
    tagline: "Minimalist 2D stickman storytelling inside atmospheric 3D worlds.",
    description:
      "Turns complex psychology, finance, or everyday ideas into clear visual metaphors starring expressive stick-figure characters, timed narration, and crisp vertical captions.",
    requiredCapabilities: ["LLM scripting", "Image/Video generation", "TTS narration", "FFmpeg assembly"],
    recommendedProviders: ["fal.ai", "ElevenLabs or Google Cloud TTS"],
    externalCostNote: "Billed directly to your connected fal.ai and TTS accounts based on duration and scene count.",
    accentColor: "#8B5CF6",
    secondaryAccent: "#F5B544",
    visualPattern: "stickman",
    deliverables: ["Structured script", "Scene storyboard JSON", "Generated clips/images", "Mixed narration + music", "9:16 MP4 with captions"],
    packageFiles: ["skill.json", "SKILL.md", "instructions/script.md", "instructions/storyboard.md", "instructions/visual-style.md", "instructions/audio.md", "instructions/editing.md", "prompts/scenes.md", "schemas/input.schema.json", "quality/video-checks.json"],
    workflowSteps: ["Validate idea & duration", "Write hook-driven script", "Plan 3D metaphor scenes", "Generate visuals via fal.ai", "Generate narration via chosen TTS", "Assemble & normalize MP4 in FFmpeg worker"],
    examplePrompt: "Why do smart people procrastinate even on things they care about?",
    isConceptPreview: true,
  },
  {
    id: "ls-human-body-explainer",
    slug: "human-body-explainer",
    title: "Human Body Explainer",
    category: "Educational",
    categorySlug: "educational",
    format: "short_form",
    aspectRatio: "9:16",
    supportedDurations: ["30s", "60s", "90s"],
    accessLevel: "free",
    version: "1.0.0",
    tagline: "Clear, scientifically grounded anatomical and health explainers.",
    description:
      "Structures curious biology and health questions into visual cause-and-effect sequences with clean cutaways, accurate terminology, and readable vertical subtitles.",
    requiredCapabilities: ["LLM scripting", "Image/Video generation", "TTS narration", "FFmpeg assembly"],
    recommendedProviders: ["fal.ai", "Google Cloud TTS or ElevenLabs"],
    externalCostNote: "Charged to your own connected provider keys; platform credits cover worker rendering & storage.",
    accentColor: "#06B6D4",
    secondaryAccent: "#22C55E",
    visualPattern: "storyboard",
    deliverables: ["Fact-checked outline", "Scene storyboard", "Anatomical visual scenes", "Clean voiceover", "9:16 MP4"],
    packageFiles: ["skill.json", "SKILL.md", "instructions/script.md", "instructions/visual-style.md", "instructions/audio.md", "quality/video-checks.json", "quality/audio-checks.json"],
    workflowSteps: ["Structure accurate biology beats", "Split into visual cutaway scenes", "Generate clean visuals", "Synthesize narration", "Render & run QC checks"],
    examplePrompt: "What actually happens inside your brain during the first 10 minutes of sleep?",
    isConceptPreview: true,
  },
  {
    id: "ls-gaming-story-shorts",
    slug: "gaming-story-shorts",
    title: "Gaming Story Shorts",
    category: "Gaming",
    categorySlug: "gaming",
    format: "short_form",
    aspectRatio: "9:16",
    supportedDurations: ["30s", "60s", "90s"],
    accessLevel: "free",
    version: "1.0.0",
    tagline: "Fast-paced original blocky/stylized stories built for short-form twists.",
    description:
      "Creates original stylized gaming-inspired narratives with sharp hooks, rapid escalation, reaction beats, and bold vertical captions—without using protected game IP or logos.",
    requiredCapabilities: ["LLM scripting", "Image/Video generation", "TTS narration", "FFmpeg assembly"],
    recommendedProviders: ["fal.ai", "ElevenLabs or Google Cloud TTS"],
    externalCostNote: "External generation billed directly by fal.ai and your chosen TTS provider.",
    accentColor: "#3B82F6",
    secondaryAccent: "#60A5FA",
    visualPattern: "pixel",
    deliverables: ["Twist-driven script", "Character consistency sheet", "Scene assets", "Voiceover & SFX mix", "9:16 MP4"],
    packageFiles: ["skill.json", "SKILL.md", "instructions/script.md", "instructions/storyboard.md", "prompts/image-generation.md", "prompts/video-generation.md"],
    workflowSteps: ["Write 3-beat hook/twist script", "Lock original character tokens", "Generate scene clips", "Mix narration & SFX", "Assemble vertical MP4"],
    examplePrompt: "The player who discovered a hidden room behind the tutorial wall.",
    isConceptPreview: true,
  },
  {
    id: "ls-interesting-facts-shorts",
    slug: "interesting-facts-shorts",
    title: "Interesting Facts Shorts",
    category: "Facts",
    categorySlug: "facts",
    format: "short_form",
    aspectRatio: "9:16",
    supportedDurations: ["15s", "30s", "60s"],
    accessLevel: "free",
    version: "1.0.0",
    tagline: "Crisp high-retention vertical facts engineered with clean pacing and captions.",
    description:
      "Produces tight curiosity-driven fact shorts featuring instant opening hooks, frequent visual resets, synced bold captions, and clean loudness-normalized narration.",
    requiredCapabilities: ["LLM scripting", "Image/Video generation", "TTS narration", "FFmpeg assembly"],
    recommendedProviders: ["fal.ai", "Google Cloud TTS or ElevenLabs"],
    externalCostNote: "Lowest external provider cost among launch skills due to compact short-form scene counts.",
    accentColor: "#22C55E",
    secondaryAccent: "#8B5CF6",
    visualPattern: "shorts",
    deliverables: ["Verified fact script", "Rapid beat storyboard", "Generated scenes", "Synced captions & VO", "9:16 MP4"],
    packageFiles: ["skill.json", "SKILL.md", "instructions/script.md", "instructions/editing.md", "schemas/input.schema.json", "quality/audio-checks.json"],
    workflowSteps: ["Select & verify crisp facts", "Build 2–4s visual beats", "Generate scene visuals", "Synthesize narration", "Burn captions & export MP4"],
    examplePrompt: "3 surprising engineering secrets hidden inside everyday airports.",
    isConceptPreview: true,
  },
  {
    id: "ls-cinematic-history-documentary",
    slug: "cinematic-history-documentary",
    title: "Cinematic History Documentary",
    category: "Documentary",
    categorySlug: "documentary",
    format: "long_form",
    aspectRatio: "16:9",
    supportedDurations: ["5min", "10min", "15min", "20min"],
    accessLevel: "premium",
    version: "1.0.0",
    tagline: "Chaptered historical storytelling with grounded lighting and authoritative narration.",
    description:
      "Orchestrates long-form historical documentaries using batched scene generation, cohesive period visual direction, chapter cards, multi-segment narration, and ducked cinematic music.",
    requiredCapabilities: ["LLM scripting", "Image/Video generation", "TTS narration", "FFmpeg assembly"],
    recommendedProviders: ["fal.ai", "ElevenLabs"],
    externalCostNote: "Long-form videos generate significantly more scenes; cost estimate shown before starting.",
    accentColor: "#F5B544",
    secondaryAccent: "#EF4444",
    visualPattern: "vox",
    deliverables: ["Chaptered research brief", "Full narration script", "Batched storyboard JSON", "Generated historical scenes", "16:9 mixed MP4"],
    packageFiles: ["skill.json", "SKILL.md", "instructions/script.md", "instructions/storyboard.md", "instructions/visual-style.md", "instructions/audio.md", "instructions/editing.md", "schemas/storyboard.schema.json", "quality/video-checks.json"],
    workflowSteps: ["Research & chapter outline", "Long-form scriptwriting", "Batched scene storyboarding", "Generate visual assets in batches", "Multi-segment TTS & music ducking", "Assemble, QC & export 16:9 MP4"],
    examplePrompt: "How did the ancient Egyptian pyramids get built?",
    isConceptPreview: true,
  },
  {
    id: "ls-mystery-investigation",
    slug: "mystery-and-investigation",
    title: "Mystery and Investigation",
    category: "Documentary",
    categorySlug: "documentary",
    format: "long_form",
    aspectRatio: "16:9",
    supportedDurations: ["5min", "10min", "15min", "20min"],
    accessLevel: "premium",
    version: "1.0.0",
    tagline: "Atmospheric low-key reconstructions, timeline clues, and suspenseful pacing.",
    description:
      "Guides long-form mystery and investigative narratives through eerie cold opens, clue progression, restrained soundscapes, timestamp overlays, and clear separation of confirmed fact vs theory.",
    requiredCapabilities: ["LLM scripting", "Image/Video generation", "TTS narration", "FFmpeg assembly"],
    recommendedProviders: ["fal.ai", "ElevenLabs"],
    externalCostNote: "User-paid external APIs; scene-level retry preserves completed assets if any step fails.",
    accentColor: "#EF4444",
    secondaryAccent: "#64748B",
    visualPattern: "fern",
    deliverables: ["Cold-open investigative script", "Timeline clue sheet", "Atmospheric scene clips", "Narration + ambience mix", "16:9 MP4"],
    packageFiles: ["skill.json", "SKILL.md", "instructions/script.md", "instructions/visual-style.md", "instructions/audio.md", "prompts/scenes.md", "quality/audio-checks.json"],
    workflowSteps: ["Structure mystery chapters", "Draft cold open & clue beats", "Generate moody visual scenes", "Produce narration & ambient stems", "Mix & export 16:9 MP4"],
    examplePrompt: "The vanished maritime transponder signal that puzzled investigators for a decade.",
    isConceptPreview: true,
  },
  {
    id: "ls-emotional-storytelling",
    slug: "emotional-storytelling",
    title: "Emotional Storytelling",
    category: "2D animation",
    categorySlug: "2d-animation",
    format: "long_form",
    aspectRatio: "16:9",
    supportedDurations: ["5min", "10min", "15min"],
    accessLevel: "premium",
    version: "1.0.0",
    tagline: "Illustrated 2D narratives with cohesive character sheets and emotive pacing.",
    description:
      "Creates warm, story-driven 2D animated videos with locked character continuity, atmospheric color arcs matching emotional shifts, intimate narration, and gentle music beds.",
    requiredCapabilities: ["LLM scripting", "Image/Video generation", "TTS narration", "FFmpeg assembly"],
    recommendedProviders: ["fal.ai", "ElevenLabs or Google Cloud TTS"],
    externalCostNote: "External image/video and voice generation billed directly to your connected accounts.",
    accentColor: "#EC4899",
    secondaryAccent: "#8B5CF6",
    visualPattern: "storyboard",
    deliverables: ["Character continuity bible", "Emotional arc script", "Illustrated 2D scenes", "Warm narration + score", "16:9 MP4"],
    packageFiles: ["skill.json", "SKILL.md", "instructions/script.md", "instructions/visual-style.md", "prompts/image-generation.md", "schemas/input.schema.json"],
    workflowSteps: ["Lock character visual tokens", "Write emotive chapter beats", "Generate cohesive 2D scenes", "Synthesize warm narration", "Assemble with fades & score"],
    examplePrompt: "The quiet watchmaker who spent 40 years fixing townspeople's forgotten keepsakes.",
    isConceptPreview: true,
  },
  {
    id: "ls-realistic-science-explainer",
    slug: "realistic-science-explainer",
    title: "Realistic Science Explainer",
    category: "3D animation",
    categorySlug: "3d-animation",
    format: "long_form",
    aspectRatio: "16:9",
    supportedDurations: ["5min", "10min", "15min"],
    accessLevel: "premium",
    version: "1.0.0",
    tagline: "Precision PBR-inspired science and engineering deep dives.",
    description:
      "Structures technical explanations progressing from exterior silhouette to internal cutaway mechanics, paired with calm scientific narration and clean 16:9 visual pacing.",
    requiredCapabilities: ["LLM scripting", "Image/Video generation", "TTS narration", "FFmpeg assembly"],
    recommendedProviders: ["fal.ai", "Google Cloud TTS or ElevenLabs"],
    externalCostNote: "Higher visual detail models incur higher fal.ai per-second costs; estimates shown before generation.",
    accentColor: "#38BDF8",
    secondaryAccent: "#8B5CF6",
    visualPattern: "captions",
    deliverables: ["Technical accuracy outline", "Cutaway storyboard", "Photorealistic scene assets", "Calm narration mix", "16:9 MP4"],
    packageFiles: ["skill.json", "SKILL.md", "instructions/script.md", "instructions/storyboard.md", "instructions/visual-style.md", "quality/video-checks.json"],
    workflowSteps: ["Verify core physical stages", "Storyboard macro & cutaway shots", "Generate scene assets", "Synthesize narration", "Render & run QC"],
    examplePrompt: "How modern jet engine turbine blades survive temperatures hotter than their melting point.",
    isConceptPreview: true,
  },
  {
    id: "ls-product-showcase",
    slug: "product-showcase",
    title: "Product Showcase",
    category: "Marketing",
    categorySlug: "marketing",
    format: "short_form",
    aspectRatio: "9:16",
    supportedDurations: ["15s", "30s", "60s"],
    accessLevel: "premium",
    version: "1.0.0",
    tagline: "Clean studio-lit product launch reels with crisp value callouts.",
    description:
      "Turns product benefits and user-supplied references into sleek vertical showcase clips featuring hero macro reveals, rhythmic feature callouts, and clear closing CTAs.",
    requiredCapabilities: ["LLM scripting", "Image/Video generation", "TTS narration", "FFmpeg assembly"],
    recommendedProviders: ["fal.ai", "ElevenLabs or Google Cloud TTS"],
    externalCostNote: "Charged to your own provider accounts; supports optional user-uploaded product images.",
    accentColor: "#F5B544",
    secondaryAccent: "#8B5CF6",
    visualPattern: "shorts",
    deliverables: ["Conversion-focused script", "Feature callout storyboard", "Studio visual clips", "Music + VO mix", "9:16 MP4"],
    packageFiles: ["skill.json", "SKILL.md", "instructions/script.md", "instructions/editing.md", "prompts/video-generation.md", "examples/example-project.json"],
    workflowSteps: ["Define hero angle & benefits", "Storyboard crisp reveals", "Generate visuals from references", "Mix upbeat music & VO", "Export launch-ready MP4"],
    examplePrompt: "Launch reel for a minimalist aluminum desk lamp with wireless charging.",
    isConceptPreview: true,
  },
  {
    id: "ls-long-form-educational",
    slug: "long-form-educational-video",
    title: "Long-form Educational Video",
    category: "YouTube",
    categorySlug: "youtube",
    format: "long_form",
    aspectRatio: "16:9",
    supportedDurations: ["5min", "10min", "15min", "20min"],
    accessLevel: "premium",
    version: "1.0.0",
    tagline: "Structured YouTube lessons built for clarity, chapters, and retention.",
    description:
      "Transforms dense topics into well-paced 5–20 minute educational videos complete with chapter recaps, clear visual analogies, batched scenes, configurable subtitles, and polished narration.",
    requiredCapabilities: ["LLM scripting", "Image/Video generation", "TTS narration", "FFmpeg assembly"],
    recommendedProviders: ["fal.ai", "Google Cloud TTS or ElevenLabs"],
    externalCostNote: "Uses batched generation so you can regenerate individual scenes without repaying for the whole video.",
    accentColor: "#8B5CF6",
    secondaryAccent: "#22C55E",
    visualPattern: "vox",
    deliverables: ["Chapter outline", "Full lesson script", "Batched visual storyboard", "Multi-chapter narration", "16:9 MP4"],
    packageFiles: ["skill.json", "SKILL.md", "instructions/script.md", "instructions/storyboard.md", "instructions/audio.md", "instructions/editing.md", "schemas/storyboard.schema.json"],
    workflowSteps: ["Plan learning outcomes & chapters", "Write conversational lesson script", "Batch storyboard scenes", "Generate visuals & narration", "Assemble with configurable captions"],
    examplePrompt: "A complete beginner's guide to how compound interest actually works over 30 years.",
    isConceptPreview: true,
  },
] as const;

export const LAUNCH_CATEGORIES = [
  { slug: "3d-animation", name: "3D animation" },
  { slug: "educational", name: "Educational" },
  { slug: "gaming", name: "Gaming" },
  { slug: "facts", name: "Facts" },
  { slug: "documentary", name: "Documentary" },
  { slug: "2d-animation", name: "2D animation" },
  { slug: "marketing", name: "Marketing" },
  { slug: "youtube", name: "YouTube" },
] as const;

export function getLaunchSkillBySlug(slug: string): LaunchSkill | undefined {
  return LAUNCH_SKILLS.find((s) => s.slug === slug);
}

export function filterLaunchSkills(params: {
  q?: string;
  format?: "all" | LaunchVideoFormat;
  access?: "all" | LaunchAccessLevel;
  category?: string;
}): LaunchSkill[] {
  const q = params.q?.trim().toLowerCase() ?? "";
  return LAUNCH_SKILLS.filter((s) => {
    if (params.format && params.format !== "all" && s.format !== params.format) return false;
    if (params.access && params.access !== "all" && s.accessLevel !== params.access) return false;
    if (params.category && params.category !== "all" && s.categorySlug !== params.category) return false;
    if (q) {
      const hay = `${s.title} ${s.category} ${s.tagline} ${s.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
