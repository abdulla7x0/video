import type { SkillDefinition } from "./types";

export const FREE_STARTER_SKILLS: SkillDefinition[] = [
  {
    id: "sk-3d-stickman",
    slug: "3d-stickman",
    name: "3D Stickman Storytelling",
    tagline: "Expressive 2D stick-figure characters inside atmospheric Three.js 3D worlds.",
    description:
      "Teaches your AI agent to plan, stage, light, animate, and render crisp minimalist stickman characters placed inside moody 3D rooms, streets, or abstract explainer stages—ideal for psychology, history, finance, and story channels.",
    categorySlug: "3d-video",
    categoryName: "3D Video",
    difficulty: "beginner",
    isPremium: false,
    isFeatured: true,
    priceCents: 0,
    packSlug: "faceless-channel-pack",
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["3d", "stickman", "storytelling", "threejs", "explainer"],
    toolsRequired: ["Three.js", "Remotion", "FFmpeg", "Node.js"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: false,
    externalApisNote: "Works 100% locally with free TTS (Edge-TTS/Piper) or optional paid ElevenLabs voice.",
    accentColor: "#F97316",
    secondaryAccent: "#FBBF24",
    previewAspect: "9:16",
    visualPattern: "stickman",
    version: "1.2.0",
    versions: [
      { version: "1.2.0", date: "2026-12-10", changelog: "Added automatic camera dolly presets and subtle idle breathing cycle." },
      { version: "1.1.0", date: "2026-11-18", changelog: "Improved rim-light contrast for mobile readability." },
      { version: "1.0.0", date: "2026-10-25", changelog: "Initial release with 12 stickman pose rigs and Remotion export pipeline." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: 3d-stickman
description: Build expressive 2D stick-figure explainer videos inside lit Three.js 3D environments rendered with Remotion and FFmpeg.
when_to_use: When the user provides a script or idea for a psychology, finance, history, or everyday storytelling short/video featuring minimalist stick characters in 3D space.
---

# 3D Stickman Storytelling Workflow

## Step 1 — Parse Script Into Beat Sheet
Read the user's script and map each scene (3–7 seconds max) to:
- Environment set (minimal desk, glowing corridor, split stage, city rooftop, mind vault)
- Character count & emotional pose (neutral, thinking, shocked, celebrating, running, slumped)
- Single hero prop (clock, coin stack, doorway, chart pillar, glowing phone)
- Camera move (slow push-in, lateral parallax slide, whip-pan transition, overhead reveal)

## Step 2 — Scaffold the 3D Stage
Use Three.js inside Remotion (\`@remotion/three\`) or Playwright frame capture:
- Ground plane with matte dark asphalt/slate roughness \`0.85\`
- One warm key light (\`#FDBA74\`) at 45° front-right + cool rim light (\`#38BDF8\`) from back-left
- Exponential fog matching background hex to create instant cinematic depth
- Keep polygon budget low for fast local rendering (< 30k tris per scene)

## Step 3 — Character Rigging & Readability
- Render stickman torso/limbs as bold rounded capsules/billboards facing slightly toward camera
- Head: solid off-white circle (\`#F8FAFC\`) with subtle expressive brow/mouth SVG states
- Never let background contrast drop below 4.5:1 against the head silhouette
- Add continuous micro-motion (breathing, slight head tilt on emphasis words, shadow grounding)

## Step 4 — Timing, Audio & Captions
- Generate narration audio first and measure exact sentence timestamps
- Lock scene cuts 80–120ms BEFORE the matching spoken keyword
- Place word-highlighted bold captions at lower-third safe zone (never covering character face)
- Layer subtle whoosh SFX on camera moves and soft room tone at -26 LUFS

## Step 5 — Final Render & Quality Check
- Export 1080x1920 (9:16) or 1920x1080 (16:9) at 30fps H.264 (\`crf 18\`, \`yuv420p\`)
- Run FFmpeg loudness normalization to \`-14 LUFS\`
- Inspect first, middle, and final frames of every scene before delivering`,
    styleAnalysis: {
      look: "Clean ivory-white 2D stick-figure silhouettes standing on dark matte 3D stages with dramatic rim lighting and glowing hero props.",
      pacing: "Fast visual hook (0–2.5s), then crisp 3–5 second scene beats tied directly to spoken phrases.",
      colorPalette: ["#0F1115", "#1E293B", "#F8FAFC", "#F97316", "#38BDF8"],
      typography: "Bold geometric sans (Inter/Plus Jakarta Sans ExtraBold) with 2–4 word highlighted captions.",
      camera: "Slow continuous push-ins, parallax glides, and purposeful match-cuts between rooms.",
      sound: "Crisp conversational VO (-14 LUFS), minimal tense pad (-26 LUFS), tactile prop clicks and soft whooshes.",
    },
    promptTemplates: {
      scriptPrompt: "Write a punchy, curiosity-driven explainer script about {topic} designed for visual metaphors (doors, scales, timers, shadows) that a stickman can interact with in 3D space.",
      scenePrompt: "For scene {n}, describe: (1) dark 3D stage layout, (2) stickman pose + facial cue, (3) one glowing hero prop, (4) camera movement from start to end frame, (5) key word synced to SFX.",
      visualPrompt: "Minimalist 3D dark slate room with volumetric warm key light and cool blue rim light, a single crisp glowing amber {prop} on a pedestal, clean matte floor reflections, ample empty foreground for a white stickman character, cinematic depth of field.",
    },
    toolSetup: [
      { name: "Node.js 20+", required: true, purpose: "Runs Remotion & Three.js build pipeline", installCommand: "node -v", costNote: "Free" },
      { name: "Remotion + @remotion/three", required: true, purpose: "Deterministic React-based 3D frame rendering", installCommand: "npm i remotion @remotion/three three @types/three", costNote: "Free for solo/small teams" },
      { name: "FFmpeg", required: true, purpose: "Audio mixing, loudness normalization & MP4 encoding", installCommand: "brew install ffmpeg  # or apt install ffmpeg", costNote: "Free" },
      { name: "Edge-TTS / ElevenLabs", required: false, purpose: "Voiceover narration generation", installCommand: "pip install edge-tts", costNote: "Edge-TTS free; ElevenLabs paid optional" },
    ],
    editingRules: [
      "Cut every 3–5 seconds; never hold a static camera for longer than 1.5 seconds.",
      "Every abstract idea must be represented by a physical 3D prop the stickman touches, climbs, or inspects.",
      "Trigger subtle camera shake (2–3px, 120ms) only on impact reveals.",
      "Keep on-screen text to 5 words max per beat; reserve full sentences for spoken VO.",
      "Duck background music by 6dB whenever narration peaks.",
    ],
    assetChecklist: [
      "Capsule stickman rig component (idle, walk, point, think, shocked, celebrate)",
      "3 reusable lighting presets (Warm Studio, Cool Mystery, High-Alert Red)",
      "Prop library (clock, coin, phone, bar chart, doorway, ladder, lightbulb)",
      "SFX pack (soft whoosh, pop click, riser, bass thump, clock tick)",
      "Caption styling component with word-level active highlight",
    ],
    qualityChecklist: [
      "Hook visual changes inside the first 1.5 seconds.",
      "Stickman head maintains crisp separation from the background in every frame.",
      "Zero floating feet—ground contact shadow aligns directly beneath the rig.",
      "Audio normalized to -14 LUFS with zero clipping and clean voice intelligibility.",
      "Captions stay inside safe margins for TikTok/Shorts/Reels UI overlays.",
      "Every factual claim in the script is verified or clearly framed as an example.",
    ],
    exampleInput: "Topic: Why procrastinators actually care TOO much (60s, curious tone, YouTube Shorts).",
    exampleOutput: "Hook (0–3s): Stickman frozen under a giant glowing stone labeled 'PERFECT'. Scene 2 (3–9s): Camera orbits as the stickman measures a tiny blank page with a laser ruler. [Full 8-scene JSON + Three.js scene scaffold + final 1080x1920 MP4].",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Short punchy title",
  "hook": "Opening 0-3s spoken line + visual surprise",
  "cta": "Closing takeaway + light CTA",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 5,
      "narration": "Exact spoken voiceover sentence(s)",
      "onScreenText": "2-4 bold emphasis words",
      "visualDescription": "Stickman pose + minimal 3D room + ONE hero prop",
      "cameraNotes": "Start angle -> motion -> end framing",
      "sfxMusic": "SFX cue + music mood shift"
    }
  ]
}`,
    scriptRules: `You are writing for the 3D Stickman Storytelling style.
- Open with a visual contradiction or relatable sting in under 12 spoken words.
- Every scene MUST feature one concrete physical metaphor a stickman can interact with (e.g., shrinking floor, heavy glass box, split staircase, glowing timer).
- Keep narration conversational, punchy, and free of corporate filler. Use short sentences (8–16 words).
- Keep scene durations between 3 and 7 seconds for 30s/60s videos, or 6–12 seconds for 3min/8min videos.
- Avoid trademarked characters or copyrighted logos.`,
  },
  {
    id: "sk-reference-video-analyzer",
    slug: "reference-video-analyzer",
    name: "Reference-Video Analyzer",
    tagline: "Break down any permitted video into pacing, shot grammar, color, and edit rules.",
    description:
      "Teaches your AI agent to inspect a user-supplied video file frame-by-frame with FFmpeg, transcribe audio pacing, measure cut frequency, extract hex color palettes, and output a reusable style specification you can apply to original scripts.",
    categorySlug: "research-creative-tools",
    categoryName: "Research & Creative Tools",
    difficulty: "beginner",
    isPremium: false,
    isFeatured: true,
    priceCents: 0,
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["analysis", "breakdown", "research", "ffmpeg", "pacing"],
    toolsRequired: ["FFmpeg", "Python", "Whisper (local)"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: false,
    externalApisNote: "Runs 100% locally using FFmpeg, Python, and optional local Whisper.",
    accentColor: "#06B6D4",
    secondaryAccent: "#22D3EE",
    previewAspect: "16:9",
    visualPattern: "analyzer",
    version: "1.0.2",
    versions: [
      { version: "1.0.2", date: "2026-12-02", changelog: "Added automatic median shot-length histogram calculation." },
      { version: "1.0.0", date: "2026-10-12", changelog: "Initial release with scene-change extraction and color palette sampler." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: reference-video-analyzer
description: Reverse-engineer the visual rhythm, shot language, color palette, typography, and audio pacing of a permitted reference video file.
when_to_use: When the user provides a local video file they have rights to study and wants a structured style blueprint or shot-by-shot teardown.
---

# Reference-Video Analyzer Workflow

## Step 1 — Confirm Rights & Inspect Metadata
Ask the user to confirm they own or have permission to analyze the video. Run \`ffprobe\` to capture duration, resolution, FPS, codec, and audio channels.

## Step 2 — Detect Cuts & Extract Keyframes
Run FFmpeg scene detection (\`select='gt(scene,0.32)'\`) to log exact cut timestamps and extract one representative PNG per shot into \`./analysis/frames/\`. Compute average shot length (ASL) and cuts-per-minute.

## Step 3 — Sample Color & Lighting Signatures
Use Python (Pillow/NumPy) to cluster dominant hex colors per act (hook, body, climax, outro) and flag luminance shifts between scenes.

## Step 4 — Analyze Audio & Hook Pacing
Transcribe narration locally with Whisper (or read user transcript). Calculate words-per-minute (WPM), silence gaps > 400ms, and measure how fast the visual hook resolves.

## Step 5 — Deliver Original Style Blueprint
Write \`./analysis/style-blueprint.md\` describing broad techniques (framing, rhythm, transitions, typography style) WITHOUT copying protected scripts, assets, logos, or characters.`,
    styleAnalysis: {
      look: "Clean diagnostic contact sheets, timestamped frame grids, hex swatches, and pacing waveform graphs.",
      pacing: "Analytical precision—groups observations by Hook (0–5s), Retention Loop, Escalation, and Resolution.",
      colorPalette: ["#0B1220", "#162033", "#06B6D4", "#E2E8F0", "#F59E0B"],
      typography: "Monospace timestamps paired with crisp sans-serif structural labels.",
      camera: "Catalogs shot size (ECU, CU, MS, WS), lens feel, and motion vectors per cut.",
      sound: "Measures WPM, LUFS loudness, silence density, and SFX transition anchors.",
    },
    promptTemplates: {
      scriptPrompt: "Convert the findings from analyzing {topic} into a clear creator teardown explaining WHY each pacing decision retains attention.",
      scenePrompt: "Document shot {n} with start/end timestamp, shot size, focal subject, camera movement, transition type, and audio trigger.",
      visualPrompt: "Minimalist technical contact-sheet diagram displaying 6 evenly spaced video frame thumbnails with cyan bounding annotations, hex color swatch bar beneath, and clean timeline ruler.",
    },
    toolSetup: [
      { name: "FFmpeg / ffprobe", required: true, purpose: "Metadata inspection, cut detection & frame extraction", installCommand: "brew install ffmpeg", costNote: "Free" },
      { name: "Python 3.10+", required: true, purpose: "Palette clustering & pacing stats", installCommand: "pip install pillow numpy", costNote: "Free" },
      { name: "faster-whisper", required: false, purpose: "Local speech transcription for WPM analysis", installCommand: "pip install faster-whisper", costNote: "Free" },
    ],
    editingRules: [
      "Always pair numerical pacing metrics (ASL, WPM, cut count) with actionable creative takeaways.",
      "Separate broad stylistic techniques from copyrighted content—never instruct agents to clone assets or scripts verbatim.",
      "Highlight the exact timestamp where visual tension rises or resets.",
    ],
    assetChecklist: [
      "Scene-detect shell command template",
      "Hex palette clustering script (extract_palette.py)",
      "Shot-by-shot Markdown table template",
      "Style-blueprint JSON export schema",
    ],
    qualityChecklist: [
      "User confirmed rights to inspect the source video.",
      "Exact duration, resolution, FPS, and total detected cuts recorded.",
      "At least 5 keyframe contact sheets saved cleanly.",
      "Output contains zero copied dialogue or protected brand instructions.",
    ],
    exampleInput: "Analyze ./reference_doc.mp4 (90 seconds) and output an original style blueprint for a science explainer channel.",
    exampleOutput: "Style Blueprint: 38 cuts (2.36s ASL), 158 WPM narration, 3-color teal/slate/amber grade, 1.4s hook reset, plus 12 contact-sheet PNGs.",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Teardown title",
  "hook": "Key pattern discovered in the first 3 seconds",
  "cta": "How to apply this blueprint ethically to original videos",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 6,
      "narration": "Analytical narration explaining the technique",
      "onScreenText": "Metric label (e.g., ASL: 2.3s)",
      "visualDescription": "Frame/diagram to show during the breakdown",
      "cameraNotes": "Highlight/zoom animation on the frame grid",
      "sfxMusic": "Subtle analytical UI click / pulse"
    }
  ]
}`,
    scriptRules: `You are writing a clear, educational video teardown/analysis script.
- Focus strictly on craft: pacing, visual hierarchy, color contrast, camera intent, audio rhythm.
- Never plagiarize or recreate another creator's copyrighted script, characters, or trademarks.
- Anchor observations in concrete structural moments (hook, pattern interrupt, escalation, payoff).`,
  },
  {
    id: "sk-script-to-storyboard",
    slug: "script-to-storyboard",
    name: "Script-to-Storyboard",
    tagline: "Turn any rough script into a production-ready shot list and visual storyboard.",
    description:
      "Converts spoken narration or bullet outlines into frame-accurate shot cards containing shot sizes, lighting intent, continuity locks, AI visual prompts, and camera directions that downstream video agents can execute cleanly.",
    categorySlug: "research-creative-tools",
    categoryName: "Research & Creative Tools",
    difficulty: "beginner",
    isPremium: false,
    isFeatured: false,
    priceCents: 0,
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["storyboard", "shotlist", "pre-production", "planning"],
    toolsRequired: ["Markdown", "JSON", "Optional Image API"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: false,
    externalApisNote: "No paid APIs required for structured shot lists; optional image API only if generating sketch panels.",
    accentColor: "#10B981",
    secondaryAccent: "#34D399",
    previewAspect: "16:9",
    visualPattern: "storyboard",
    version: "1.1.0",
    versions: [
      { version: "1.1.0", date: "2026-12-05", changelog: "Added character/prop continuity lock table across scenes." },
      { version: "1.0.0", date: "2026-10-10", changelog: "Initial release." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: script-to-storyboard
description: Transform any draft video script into a structured, continuity-locked storyboard and shot list ready for AI agents or human editors.
when_to_use: When the user already has a script or outline and wants exact shots, camera moves, framing, visual prompts, and timing per line.
---

# Script-to-Storyboard Workflow

## Step 1 — Segment By Visual Idea
Split the script wherever the viewer should see a NEW image, location, or action—never blindly per paragraph. Aim for 3–6s per shot in short-form and 5–10s in long-form.

## Step 2 — Create a Continuity Sheet
Lock recurring visual tokens:
- Character appearance (wardrobe, silhouette, color accent)
- Environment lighting mood & time of day
- Core color palette (max 4 hex values)

## Step 3 — Assign Shot Grammar
For every scene specify: Shot Size (WS/MS/CU/ECU), Camera Angle (eye, low, high, top-down), Movement (static, dolly, pan, orbit, handheld), Transition (hard cut, J-cut, match cut, whip pan).

## Step 4 — Generate Ready-to-Use Visual Prompts
Write clean, specific visual prompts with consistent continuity tokens and zero vague buzzwords like "epic masterpiece".

## Step 5 — Export Both Markdown & JSON
Save \`storyboard.md\` (human readable) and \`storyboard.json\` (agent/Remotion consumable).`,
    styleAnalysis: {
      look: "Clean production slate cards with aspect-ratio frames, camera arrow icons, and numbered continuity tags.",
      pacing: "Balances establishing wide shots with tight emotional/detail inserts every 2–3 beats.",
      colorPalette: ["#0A0F0D", "#15231D", "#10B981", "#E5E7EB", "#F59E0B"],
      typography: "Structured technical labels paired with readable narration blocks.",
      camera: "Enforces classical 180-degree rule and purposeful lens progression.",
      sound: "Marks J-cuts and L-cuts explicitly so audio leads visual transitions smoothly.",
    },
    promptTemplates: {
      scriptPrompt: "Refine {topic} into tight voiceover beats where every line clearly implies a concrete image.",
      scenePrompt: "Shot {n}: shot size, lens mm, camera move, foreground/midground/background layers, continuity tokens.",
      visualPrompt: "Clean graphite storyboard frame sketch, {framing}, clear directional motion arrows in emerald ink, concise framing border, studio production board layout.",
    },
    toolSetup: [
      { name: "Any AI Agent", required: true, purpose: "Generates storyboard.md & storyboard.json", installCommand: "No install required", costNote: "Free" },
      { name: "Optional Image API", required: false, purpose: "Generates quick sketch panels for review", installCommand: "Optional BYOK key", costNote: "Pay-per-image only if used" },
    ],
    editingRules: [
      "Never put two identical shot sizes back-to-back unless creating an intentional jump cut.",
      "Keep narration word count synced to duration (~2.5 words/sec for calm VO, ~3.0 for Shorts).",
      "Repeat exact continuity tokens in every visual prompt.",
    ],
    assetChecklist: ["Continuity lock sheet", "Shot-size progression table", "storyboard.json schema", "Markdown print template"],
    qualityChecklist: [
      "Total shot durations sum cleanly to the target runtime (±5%).",
      "Every scene includes shot size, camera motion, lighting mood, and transition.",
      "Zero contradictory character or location descriptions.",
      "Prompts omit banned fluff adjectives.",
    ],
    exampleInput: "Turn this 180-word explainer about how GPS works into a 60-second vertical storyboard.",
    exampleOutput: "12 numbered shots with 9:16 framing, 3-satellite orbit continuity locks, J-cut cues, and copy-ready prompts.",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Storyboard title",
  "hook": "Opening visual + spoken hook",
  "cta": "Closing shot + call to action",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 5,
      "narration": "Spoken line for this exact shot",
      "onScreenText": "Optional shot label or key graphic text",
      "visualDescription": "WS/MS/CU + foreground/midground/background + lighting",
      "cameraNotes": "Lens + movement + transition into next shot",
      "sfxMusic": "J-cut / SFX / music cue"
    }
  ]
}`,
    scriptRules: `You are an experienced storyboard artist and director.
- Break narration into distinct, visually shootable shots (never pack 3 unrelated locations into 1 scene).
- Always vary shot sizes (Wide -> Medium -> Close-Up -> Insert) to sustain momentum.
- Specify concrete camera movements and continuity details in every scene.`,
  },
  {
    id: "sk-auto-captions-and-editing",
    slug: "auto-captions-and-editing",
    name: "Auto-Captions & Editing",
    tagline: "Tighten raw footage, cut dead air, clean audio, and burn crisp dynamic captions.",
    description:
      "Teaches your AI agent a repeatable post-production pipeline using FFmpeg and Whisper: transcribe footage, remove awkward pauses and filler words, normalize voice loudness, apply subtle punch-in zooms, and render platform-safe animated subtitles.",
    categorySlug: "video-editing",
    categoryName: "Video Editing",
    difficulty: "beginner",
    isPremium: false,
    isFeatured: true,
    priceCents: 0,
    packSlug: "faceless-channel-pack",
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["editing", "captions", "whisper", "ffmpeg", "talking-head"],
    toolsRequired: ["FFmpeg", "Whisper / faster-whisper", "Python"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: false,
    externalApisNote: "100% free local workflow—no cloud transcription or rendering fees.",
    accentColor: "#EAB308",
    secondaryAccent: "#FDE047",
    previewAspect: "9:16",
    visualPattern: "captions",
    version: "1.3.0",
    versions: [
      { version: "1.3.0", date: "2026-12-12", changelog: "Added smart filler-word review JSON before cutting." },
      { version: "1.2.0", date: "2026-11-22", changelog: "Improved ASS subtitle safe-margin offsets for Reels & Shorts." },
      { version: "1.0.0", date: "2026-10-08", changelog: "Initial FFmpeg + Whisper auto-edit pipeline." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: auto-captions-and-editing
description: Automatically transcribe, trim dead air, remove mistakes, normalize audio, and burn stylish word-highlighted captions into raw video footage.
when_to_use: When the user has raw talking-head, tutorial, or podcast footage and wants a clean edited MP4 with accurate modern captions.
---

# Auto-Captions & Editing Workflow

## Step 1 — Transcribe With Word-Level Timestamps
Run \`faster-whisper\` (model \`medium\` or \`large-v3\`) with \`word_timestamps=True\` and save \`transcript.json\`.

## Step 2 — Detect Dead Air & Mistakes (Non-Destructive)
Identify silences > 0.45s, repeated false starts, and filler words ("um", "uh", "like"). Save an editable \`cut_plan.json\` first and confirm with the user before deleting any segment.

## Step 3 — Assemble Jump-Cuts & Subtle Punch-Ins
Use FFmpeg concat demuxer or filter_complex with 30ms audio crossfades so cuts never pop. Alternate 1.0x and 1.12x zoom on consecutive ideas to keep visual energy fresh.

## Step 4 — Clean Voice Audio
Apply high-pass filter (80Hz), gentle compression (3:1), de-esser, and EBU R128 loudness normalization to \`-14 LUFS\` (\`-1.5 dBTP\`).

## Step 5 — Generate & Burn Word-Highlighted Captions
Export \`captions.ass\` (max 3–4 words per line, bold sans-serif, high-contrast stroke/shadow, bottom safe zone y-offset) and burn onto the final 1080p MP4.`,
    styleAnalysis: {
      look: "Clean, high-retention talking-head polish with subtle zoom alternates and bold word-highlighted captions.",
      pacing: "Zero dead air > 0.45s; smooth 30ms crossfades; visual scale jump every 6–10 seconds.",
      colorPalette: ["#111111", "#FFFFFF", "#EAB308", "#22C55E"],
      typography: "Heavy grotesque sans (Montserrat/Inter Black), max 2 lines, 3–4 words per cue.",
      camera: "Alternating 100% / 112% reframed punch-ins centered on eye-line.",
      sound: "Broadcast-clean voice (-14 LUFS), subtle room tone floor, zero plosive pops.",
    },
    promptTemplates: {
      scriptPrompt: "Polish this spoken transcript for {topic} into tight punchy chapters while keeping the speaker's authentic voice.",
      scenePrompt: "Identify cut points, emphasis words for yellow highlight, and subtle zoom moments.",
      visualPrompt: "Minimal editing timeline graphic showing clean waveform trimming, highlighted word captions in amber, and vertical safe-zone margins.",
    },
    toolSetup: [
      { name: "FFmpeg", required: true, purpose: "Trimming, zoom cuts, audio polish & ASS burn-in", installCommand: "brew install ffmpeg", costNote: "Free" },
      { name: "faster-whisper", required: true, purpose: "Accurate local word-level transcription", installCommand: "pip install faster-whisper", costNote: "Free" },
      { name: "Python 3.10+", required: true, purpose: "Builds cut_plan.json & styled .ass captions", installCommand: "python3 --version", costNote: "Free" },
    ],
    editingRules: [
      "Always preserve 60–90ms of natural breath padding around cuts so speech sounds human.",
      "Never place captions directly over the speaker's chin or below the bottom 20% UI zone on vertical video.",
      "Highlight at most 1–2 power words per caption group.",
    ],
    assetChecklist: ["transcribe.py", "build_ass_captions.py", "safe_zone_overlay.png", "loudnorm FFmpeg preset"],
    qualityChecklist: [
      "Audio peaks stay below -1.0 dBTP with consistent -14 LUFS integrated loudness.",
      "Zero audible clicks/pops at edit boundaries.",
      "Spelling checked for names, brands, and technical terms.",
      "Final captions stay legible on bright and dark frames alike.",
    ],
    exampleInput: "Edit ./raw_talk.mp4 (4m20s): cut silences, fix audio, and add clean yellow-highlight vertical captions.",
    exampleOutput: "Tight 2m55s MP4 (-14 LUFS), cut_plan.json, captions.ass, and zero-clipping QC summary.",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Video edit plan title",
  "hook": "Strongest punchline line to place first (0-3s)",
  "cta": "Clean outro prompt",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 6,
      "narration": "Tightened spoken segment",
      "onScreenText": "HIGHLIGHTED caption words",
      "visualDescription": "Framing (100% vs 112% punch-in) + optional B-roll insert",
      "cameraNotes": "Zoom/reframe cue",
      "sfxMusic": "Subtle pop / riser / silence beat"
    }
  ]
}`,
    scriptRules: `You are a sharp short-form video editor tightening spoken content.
- Cut throat-clearing intros and put the highest-value sentence in Scene 1.
- Keep every sentence natural to read aloud—mark 1–2 HIGHLIGHT words per scene for caption color emphasis.
- Alternate 100% / 112% framing cues and quick B-roll ideas where helpful.`,
  },
];
