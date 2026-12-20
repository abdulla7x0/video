import type { SkillDefinition } from "./types";

export const PRO_LIBRARY_SKILLS: SkillDefinition[] = [
  {
    id: "sk-vox-documentary",
    slug: "vox-style-documentary",
    name: "Vox-Style Documentary",
    tagline: "Editorial motion-graphic explainers with archival cutouts, maps, and tight journalism.",
    description:
      "Teaches your AI agent to craft crisp investigative explainer videos inspired by modern visual journalism—combining tactile paper textures, animated callout highlights, clean data charts, map zoom-ins, and disciplined narrative pacing.",
    categorySlug: "documentary",
    categoryName: "Documentary",
    difficulty: "intermediate",
    isPremium: true,
    isFeatured: true,
    priceCents: 0,
    packSlug: "faceless-channel-pack",
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["documentary", "explainer", "maps", "motion-graphics", "journalism"],
    toolsRequired: ["Remotion", "FFmpeg", "SVG/D3 Charts", "TTS"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: false,
    externalApisNote: "Uses Remotion/SVG charts locally. Optional paid stock/archive or ElevenLabs narration.",
    accentColor: "#F59E0B",
    secondaryAccent: "#EF4444",
    previewAspect: "16:9",
    visualPattern: "vox",
    version: "2.0.0",
    versions: [
      { version: "2.0.0", date: "2026-12-14", changelog: "Added animated newspaper-highlighter & SVG map route components." },
      { version: "1.1.0", date: "2026-11-01", changelog: "Added source-citation lower-third card system." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: vox-style-documentary
description: Produce sharp editorial visual-explainer documentaries using animated maps, tactile paper grain, highlighted documents, and data-driven storytelling.
when_to_use: When the user wants an informative, journalism-inspired explainer video answering a "why" or "how" question with strong visual clarity.
---

# Editorial Visual-Explainer Workflow (Vox-Inspired)

## Disclaimer
Use broad editorial motion-graphics techniques only. Do NOT copy Vox Media logos, copyrighted branding, or trademarked graphic templates.

## Step 1 — Structure Around One Central Question
Frame the video as a crisp investigative arc: Surprise Hook -> Context Setup -> Evidence Layers (Maps/Charts/Docs) -> Turning Point -> Memorable Reframe.

## Step 2 — Build Modular Visual Components (Remotion)
- **Paper Cutout Card**: off-white textured card (\`#F5F1E8\`), subtle drop shadow, gentle 2° rotation
- **Animated Highlighter**: left-to-right marker swipe (\`#FACC15\`, multiply blend) synced to spoken quote
- **Clean Data Chart**: animated SVG bar/line reveals with one accented series and large direct labels
- **Map Fly-In**: clean desaturated landmass with crisp route stroke and pulsing pin

## Step 3 — Layer Motion & Tactility
Use subtle stop-motion boil (12fps jitter on paper edges/highlights) contrasted with smooth 60/30fps camera slides. Apply light 3–5% film grain across the master composition.

## Step 4 — Sound Design & Voice
Pair calm authoritative narration with rhythmic acoustic/percussive underscore that drops out cleanly for big reveals. Use paper-rip, marker-swipe, and keyboard-tick SFX subtly.`,
    styleAnalysis: {
      look: "Warm editorial paper grain, desaturated archival imagery, bold highlighter yellow accents, crisp vector charts.",
      pacing: "Measured hook (0–5s), structured 4–7s graphic beats, breathing room for dense charts.",
      colorPalette: ["#121316", "#F5F1E8", "#FACC15", "#DC2626", "#334155"],
      typography: "High-contrast serif display headlines paired with clean grotesque UI/data labels.",
      camera: "2.5D Ken Burns push-ins, crisp lateral map pans, gentle parallax layering.",
      sound: "Calm journalistic VO, rhythmic plucked synth/percussion beds, tactile paper & marker SFX.",
    },
    promptTemplates: {
      scriptPrompt: "Write an investigative visual-explainer script answering '{topic}' with verified cause-and-effect beats and natural visual proof points.",
      scenePrompt: "Scene {n}: pick ONE visual proof type (map, highlighted document, timeline, SVG chart, or archival cutout) and animate the exact element mentioned.",
      visualPrompt: "Minimal editorial collage frame on warm textured dark charcoal paper, crisp cutout geometric diagram with bold yellow highlighter bar, clean typographic callout grid, soft studio shadow.",
    },
    toolSetup: [
      { name: "Remotion", required: true, purpose: "Animated SVG charts, highlighters & timeline layout", installCommand: "npm i remotion react react-dom", costNote: "Free for solo/small teams" },
      { name: "FFmpeg", required: true, purpose: "Final encode, grain overlay & loudness mix", installCommand: "brew install ffmpeg", costNote: "Free" },
      { name: "D3-scale / TopoJSON", required: false, purpose: "Clean accurate data charts & vector maps", installCommand: "npm i d3-scale topojson-client", costNote: "Free" },
    ],
    editingRules: [
      "Animate ONE chart series or highlighter swipe at a time—never overload viewers with simultaneous stats.",
      "Cite factual data points with subtle corner source captions.",
      "Use clean 12fps posterize effect on paper textures while keeping typography razor-sharp.",
    ],
    assetChecklist: ["Paper grain texture overlay", "Highlighter wipe SVG component", "Citation lower-third", "Animated bar/line chart components", "Map pin/route preset"],
    qualityChecklist: [
      "Every statistic has a readable unit, label, and source note.",
      "No trademarked news logos or copied brand assets.",
      "Charts remain legible on mobile screens (min 28px equivalent label size).",
      "Audio drops cleanly before the central twist/reveal.",
    ],
    exampleInput: "Topic: Why subway maps stopped being geographically accurate (3min, inquisitive tone, 16:9).",
    exampleOutput: "6-act documentary script with animated map distortion comparisons, clean SVG timeline cards, highlighter callouts, and Remotion scene code.",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Curiosity-gap headline",
  "hook": "Surprising contradiction + visual proof setup",
  "cta": "Thoughtful closing question",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 8,
      "narration": "Clear journalistic voiceover",
      "onScreenText": "Headline / stat / quote fragment",
      "visualDescription": "Chart / map / highlighted document / archival cutout description",
      "cameraNotes": "Pan/zoom path across the editorial canvas",
      "sfxMusic": "Marker swipe / paper turn / beat drop cue"
    }
  ]
}`,
    scriptRules: `You are writing an editorial visual-explainer documentary.
- Open with a concrete visual mystery or everyday anomaly.
- Structure clearly: Hook -> Background -> Mechanism/Evidence -> Turning Point -> Bigger Meaning.
- Every scene must call for a specific visual proof (map, quote highlight, timeline, bar chart, diagram).
- Never claim affiliation with Vox Media or copy proprietary branding.`,
  },
  {
    id: "sk-pixel-3d",
    slug: "pixel-3d",
    name: "Pixel 3D Explainers",
    tagline: "Vibrant voxel worlds and crisp blocky animations edited to musical beats.",
    description:
      "Teaches your AI agent to construct isometric and perspective voxel scenes in Three.js or Blender, animate crisp quantized motion, and synchronize cuts cleanly to rhythmic background music.",
    categorySlug: "3d-video",
    categoryName: "3D Video",
    difficulty: "intermediate",
    isPremium: true,
    isFeatured: false,
    priceCents: 0,
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["voxel", "pixel-3d", "threejs", "music-sync", "explainer"],
    toolsRequired: ["Three.js", "Remotion", "FFmpeg"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: false,
    externalApisNote: "100% local procedural voxel rendering—zero paid generation APIs required.",
    accentColor: "#EC4899",
    secondaryAccent: "#8B5CF6",
    previewAspect: "9:16",
    visualPattern: "pixel",
    version: "1.1.0",
    versions: [
      { version: "1.1.0", date: "2026-12-09", changelog: "Added BPM grid helper for beat-synced camera snaps." },
      { version: "1.0.0", date: "2026-10-20", changelog: "Initial procedural voxel scene builder." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: pixel-3d
description: Build colorful isometric/perspective voxel explainer videos with quantized crisp motion synced to musical beats.
when_to_use: When the user wants an eye-catching tech, gaming, science, or history explainer in stylized voxel/pixel-3D art direction.
---

# Pixel 3D (Voxel Explainer) Workflow

## Step 1 — Lock Voxel Grid & Palette
Use a strict 1-unit cube grid and a cohesive 5-color palette (avoid muddy gradients). Use crisp shadows and orthographic or 35mm perspective cameras.

## Step 2 — Procedural Diorama Blocks
Build compact floating islands/rooms representing each scene concept (server rack island, tiny voxel city, brain circuit cube, coin factory).

## Step 3 — Beat-Synced Motion
Measure BPM of the background track. Quantize object pop-ins (spring bounce) and camera snaps to 1/2 or 1/4 beat boundaries.

## Step 4 — Crisp Pixel Rendering
Disable blurry anti-aliasing where desired for retro charm, or render crisp high-res voxels with ambient occlusion for modern tactile toy look.`,
    styleAnalysis: {
      look: "Tactile miniature voxel dioramas with vivid accent blocks, crisp shadows, and floating cutaway islands.",
      pacing: "High-energy beat-locked cuts every 2–4 seconds with spring-pop transitions.",
      colorPalette: ["#141026", "#2E1A47", "#EC4899", "#38BDF8", "#FACC15"],
      typography: "Clean pixel-inspired display accents paired with bold readable sans captions.",
      camera: "Isometric 45° swings, top-down reveals, snappy rotational orbits.",
      sound: "Chiptune-hybrid or upbeat lo-fi synth bed with crisp pop/click UI SFX.",
    },
    promptTemplates: {
      scriptPrompt: "Write a snappy, upbeat visual explainer about {topic} that breaks down cleanly into miniature voxel dioramas.",
      scenePrompt: "Scene {n}: design a compact floating voxel island showing {concept}, color-coded key objects, and beat-synced pop-in order.",
      visualPrompt: "Miniature isometric voxel 3D diorama of {concept}, vibrant pink/cyan/yellow accent cubes on deep indigo background, crisp studio directional shadows, tactile matte toy finish.",
    },
    toolSetup: [
      { name: "Three.js + Remotion", required: true, purpose: "Procedural InstancedMesh voxel rendering", installCommand: "npm i three remotion @remotion/three", costNote: "Free" },
      { name: "FFmpeg", required: true, purpose: "Beat-aligned assembly & MP4 encode", installCommand: "brew install ffmpeg", costNote: "Free" },
    ],
    editingRules: [
      "Snap block reveals and camera switches to actual beat timestamps.",
      "Keep each diorama uncluttered (max 3 focal objects).",
      "Use ease-out-back spring animation for popping voxel props.",
    ],
    assetChecklist: ["Instanced voxel block builder", "BPM beat-grid helper", "Isometric camera rig", "Retro pop SFX set"],
    qualityChecklist: [
      "All cubes align accurately to the unit grid with zero Z-fighting.",
      "Major visual cuts hit on beat markers within ±40ms.",
      "Text overlays remain clean and non-pixelated for effortless reading.",
    ],
    exampleInput: "Topic: How HTTPS encryption locks your password (60s, energetic, TikTok).",
    exampleOutput: "Voxel island packet journey with padlock gate, key swap animation, and beat-matched cuts.",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Voxel explainer title",
  "hook": "Instant visual curiosity hook",
  "cta": "Fast memorable outro",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 4,
      "narration": "Crisp upbeat spoken line",
      "onScreenText": "2-3 punchy words",
      "visualDescription": "Floating voxel diorama + hero cube props",
      "cameraNotes": "Isometric angle -> beat snap move",
      "sfxMusic": "Pop SFX + beat marker"
    }
  ]
}`,
    scriptRules: `Write crisp, rhythmic, upbeat copy tailored for beat-synced voxel animation.
- Every scene should feel like a single miniature floating diorama that pops into existence.
- Keep lines tight so cuts stay around 3–5 seconds.`,
  },
  {
    id: "sk-roblox-story",
    slug: "roblox-story",
    name: "Blocky 3D Story (Roblox-Style)",
    tagline: "Original blocky 3D character storytelling built for dramatic short-form twists.",
    description:
      "Teaches your AI agent how to build expressive original blocky toy-style character stories—dialogue framing, reaction close-ups, consistent environments, and punchy cliffhanger pacing—without using protected trademarks or ripped game assets.",
    categorySlug: "3d-video",
    categoryName: "3D Video",
    difficulty: "beginner",
    isPremium: true,
    isFeatured: false,
    priceCents: 0,
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["blocky-3d", "storytelling", "shorts", "characters"],
    toolsRequired: ["Blender / Three.js", "FFmpeg", "TTS"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: false,
    externalApisNote: "Runs locally with original procedural blocky rigs. Never copies proprietary game assets.",
    accentColor: "#3B82F6",
    secondaryAccent: "#60A5FA",
    previewAspect: "9:16",
    visualPattern: "roblox",
    version: "1.0.1",
    versions: [
      { version: "1.0.1", date: "2026-12-01", changelog: "Added over-the-shoulder dialogue camera rig presets." },
      { version: "1.0.0", date: "2026-10-15", changelog: "Initial original blocky character storytelling workflow." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: roblox-story
description: Create original blocky 3D character stories with expressive dialogue cuts, reaction close-ups, and fast short-form twists.
when_to_use: When creating humorous, dramatic, or twist-based short stories featuring original stylized blocky 3D characters.
---

# Original Blocky 3D Story Workflow

## IP Safety Rule
Always create **original** stylized blocky characters and environments. Do NOT copy trademarked logos, branded avatars, or ripped proprietary game assets.

## Step 1 — Write 3-Beat Story Structure
Hook (unusual rule/crisis) -> Escalation (2 quick failed attempts) -> Twist/Payoff.

## Step 2 — Character Consistency Sheet
Lock skin tone, shirt/pants colors, hair silhouette, and accessory for each character so scenes never drift.

## Step 3 — Dialogue Camera Grammar
Use alternating over-the-shoulder shots and tight reaction zoom-ins when a character speaks a punchline or shock line.`,
    styleAnalysis: {
      look: "Bright, readable original blocky 3D toy characters inside colorful stylized rooms and towns.",
      pacing: "Fast narrative beats every 2–4 seconds with crisp reaction pauses right before punchlines.",
      colorPalette: ["#0F172A", "#2563EB", "#38BDF8", "#F97316", "#F8FAFC"],
      typography: "Playful bold rounded captions with speaker-color differentiation.",
      camera: "Over-the-shoulder dialogue framing, snappy whip cuts, reaction close-ups.",
      sound: "Expressive distinct character voices, playful boing/whoosh/dramatic boom SFX.",
    },
    promptTemplates: {
      scriptPrompt: "Write a funny, fast-moving original blocky 3D story about {topic} with a strong opening rule and an unexpected twist ending.",
      scenePrompt: "Scene {n}: character positions, facial expression swap, gesture, dialogue framing, and comic SFX.",
      visualPrompt: "Original stylized blocky toy 3D character standing in a bright miniature bedroom with soft daylight, clean smooth plastic bevels, playful cinematic depth, no logos or branded IP.",
    },
    toolSetup: [
      { name: "Blender or Three.js", required: true, purpose: "Original blocky rig & scene staging", installCommand: "brew install --cask blender", costNote: "Free" },
      { name: "FFmpeg", required: true, purpose: "Assembly, captions & audio sync", installCommand: "brew install ffmpeg", costNote: "Free" },
    ],
    editingRules: [
      "Color-code subtitles per character when multiple characters speak.",
      "Hold 0.3s comedic silence right before a twist reveal.",
      "Keep environments consistent across cuts using saved color/prop tokens.",
    ],
    assetChecklist: ["Original blocky rig", "6 swappable facial decals", "Bedroom/classroom/street sets", "Comedic SFX pack"],
    qualityChecklist: [
      "Zero protected trademarks, logos, or ripped game assets.",
      "Character outfits stay identical across every shot.",
      "Audio pacing lands cleanly with dramatic pauses.",
    ],
    exampleInput: "Topic: The kid who traded his alarm clock for an extra hour of sleep (60s, funny, 9:16).",
    exampleOutput: "3-character blocky comedy script with reaction close-ups, clock-glitch payoff, and scene camera sheet.",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Story title",
  "hook": "Opening crisis or weird rule in 1 sentence",
  "cta": "Light cliffhanger or comment question",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 4,
      "narration": "Dialogue or narrator line",
      "onScreenText": "Key reaction / speaker caption",
      "visualDescription": "Original blocky character pose + consistent room",
      "cameraNotes": "OTS / reaction close-up / whip pan",
      "sfxMusic": "Reaction SFX / playful tension bed"
    }
  ]
}`,
    scriptRules: `Write dramatic, playful, twist-driven short stories for original blocky 3D characters.
- Start directly in the middle of an absurd rule, conflict, or surprise.
- Escalate twice, then deliver a clean payoff twist.
- Never use copyrighted game names, logos, or trademarked avatars inside visual descriptions.`,
  },
  {
    id: "sk-photorealistic-3d",
    slug: "photorealistic-3d",
    name: "Photorealistic 3D Science",
    tagline: "Physically based macro renders, volumetric lighting, and high-trust scientific storytelling.",
    description:
      "Guides your AI agent through physically accurate PBR lighting, macro camera orbits, scientific cross-sections, and calm high-production-value narration for engineering, physics, space, and product deep dives.",
    categorySlug: "3d-video",
    categoryName: "3D Video",
    difficulty: "advanced",
    isPremium: true,
    isFeatured: true,
    priceCents: 0,
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["photorealistic", "blender", "science", "pbr", "product"],
    toolsRequired: ["Blender Cycles/EEVEE", "FFmpeg", "Python"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: false,
    externalApisNote: "Renders locally in Blender (GPU recommended). Optional paid cloud rendering or AI clip APIs.",
    accentColor: "#94A3B8",
    secondaryAccent: "#38BDF8",
    previewAspect: "16:9",
    visualPattern: "photo3d",
    version: "1.1.0",
    versions: [
      { version: "1.1.0", date: "2026-12-08", changelog: "Added headless Blender Python render template with denoising." },
      { version: "1.0.0", date: "2026-10-30", changelog: "Initial release." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: photorealistic-3d
description: Automate physically based Blender 3D science/product scenes with cinematic lighting, slow macro camera orbits, and crisp narration.
when_to_use: When creating realistic scientific cross-sections, mechanical teardowns, space visuals, or premium hardware storytelling.
---

# Photorealistic 3D Production Workflow

## Step 1 — Technical Script & Accuracy Check
Break the mechanism into exact physical stages (Exterior -> Cutaway -> Internal Flow -> Energy Output). Never invent misleading physics.

## Step 2 — Headless Blender Python Scene Setup
Generate modular \`bpy\` scripts configuring:
- Cycles (with OpenImageDenoise) or EEVEE Next
- Soft 3-point HDRI studio lighting + subtle volumetric haze
- Real-world millimeter/meter scale and bevel modifiers on all hard edges

## Step 3 — Camera & Color Grade
Use 50mm–85mm macro lenses with shallow depth of field (\`f/2.8\`), slow eased orbits, and AgX color management.`,
    styleAnalysis: {
      look: "Precision studio PBR metals/glass, soft rim highlights, subtle volumetric beams, crisp cutaway layers.",
      pacing: "Deliberate, awe-inspiring 6–10s macro moves letting viewers absorb detail.",
      colorPalette: ["#05070A", "#1E293B", "#94A3B8", "#38BDF8", "#F97316"],
      typography: "Clean ultra-minimal thin sans callout lines anchored to 3D parts.",
      camera: "Slow 85mm macro orbits, precision cutaway slides, steady tracking sweeps.",
      sound: "Calm authoritative narrator, deep sub-bass atmosphere, subtle mechanical hums.",
    },
    promptTemplates: {
      scriptPrompt: "Write a calm, accurate, high-production-value explainer script detailing the inner mechanics of {topic}.",
      scenePrompt: "Scene {n}: physical material shaders, cutaway state, focal length, aperture, and orbital motion path.",
      visualPrompt: "Photorealistic studio macro 3D render of {object} cutaway, brushed anodized aluminum and optical glass, dramatic volumetric rim lighting on dark obsidian sweep, shallow DOF, 85mm lens.",
    },
    toolSetup: [
      { name: "Blender 4.x", required: true, purpose: "Headless PBR rendering via Python (bpy)", installCommand: "brew install --cask blender", costNote: "Free" },
      { name: "FFmpeg", required: true, purpose: "EXR/PNG sequence encoding & audio master", installCommand: "brew install ffmpeg", costNote: "Free" },
    ],
    editingRules: [
      "Give complex mechanical cutaways at least 5 seconds of uncluttered screen time.",
      "Use clean thin leader-line labels rather than cluttered text boxes.",
      "Color-grade consistently with AgX punchy contrast.",
    ],
    assetChecklist: ["Blender AgX studio template", "Leader-line overlay component", "Sub-bass ambient bed", "Headless render batch script"],
    qualityChecklist: [
      "Zero fireflies/denoising artifacts in shadows.",
      "Hard edges include realistic bevel highlights.",
      "Scientific annotations match accurate physical terminology.",
    ],
    exampleInput: "Topic: Inside a jet engine turbine blade cooling system (3min, calm scientific tone, 16:9).",
    exampleOutput: "Blender bpy cutaway script, 85mm camera paths, precision callout script, and render commands.",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Precision science title",
  "hook": "Opening macro reveal + intriguing engineering paradox",
  "cta": "Closing awe-inspiring takeaway",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 9,
      "narration": "Calm, exact scientific narration",
      "onScreenText": "Minimal technical label",
      "visualDescription": "Material, cutaway state, lighting, physical motion",
      "cameraNotes": "Lens mm + slow macro orbit/tracking path",
      "sfxMusic": "Sub-bass texture / subtle mechanical foley"
    }
  ]
}`,
    scriptRules: `Write with calm authority, precision, and visual clarity.
- Guide the viewer progressively from exterior silhouette -> cutaway -> microscopic mechanism.
- Use vivid spatial metaphors without sacrificing factual accuracy.`,
  },
  {
    id: "sk-fern-documentary",
    slug: "fern-style-documentary",
    name: "Fern-Style Mystery Documentary",
    tagline: "Atmospheric 3D reconstructions, low-key lighting, and suspenseful investigative pacing.",
    description:
      "Teaches your AI agent to structure suspenseful long-form mystery and historical documentaries with moody low-key 3D architectural reconstructions, timestamp overlays, map pins, and tension-building audio design.",
    categorySlug: "documentary",
    categoryName: "Documentary",
    difficulty: "advanced",
    isPremium: true,
    isFeatured: true,
    priceCents: 0,
    packSlug: "faceless-channel-pack",
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["documentary", "mystery", "3d-reconstruction", "long-form", "history"],
    toolsRequired: ["Blender / Three.js", "Remotion", "FFmpeg", "TTS"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: false,
    externalApisNote: "Runs locally with Blender/Three.js. Optional paid ElevenLabs deep narrator voice.",
    accentColor: "#EF4444",
    secondaryAccent: "#64748B",
    previewAspect: "16:9",
    visualPattern: "fern",
    version: "1.4.0",
    versions: [
      { version: "1.4.0", date: "2026-12-16", changelog: "Added atmospheric fog hallway preset & cold-case timestamp HUD." },
      { version: "1.0.0", date: "2026-10-19", changelog: "Initial suspense documentary workflow." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: fern-style-documentary
description: Craft atmospheric, suspenseful investigative documentaries featuring low-key 3D reconstructions, timeline clues, and restrained tension-building audio.
when_to_use: When creating deep-dive mystery, cybersecurity, historical incident, or investigative long-form videos.
---

# Moody Investigative Documentary Workflow (Fern-Inspired)

## IP & Tone Rule
Use broad atmospheric mystery-documentary techniques only. Do NOT copy existing channel logos, scripts, or exact compositions.

## Step 1 — Cold Open With One Unanswered Detail
Begin directly inside the pivotal moment (time, place, single anomalous clue) before pulling back to establish context.

## Step 2 — Low-Key 3D Reconstructions
Stage clean desaturated architectural silhouettes lit by motivated practical sources (streetlamp, monitor glow, flashlight beam, red exit sign).

## Step 3 — Pacing & Tension Releases
Alternate tense slow-building clues with quiet black-screen breathing beats (0.8–1.2s) right before chapter turns.`,
    styleAnalysis: {
      look: "Desaturated charcoal-blue architectural 3D spaces cut by a single warm amber or crimson clue light.",
      pacing: "Slow suspenseful cold open, deliberate 6–12s moody tracking shots, clean chapter cards.",
      colorPalette: ["#060709", "#131722", "#64748B", "#EF4444", "#F59E0B"],
      typography: "Sparse monospace timestamps/coordinates paired with restrained wide-tracked chapter titles.",
      camera: "Slow eerie push-ins, drifting overhead blueprints, steady surveillance-style pans.",
      sound: "Deep measured narration, restrained dark drone, subtle heartbeat/tape-click accents.",
    },
    promptTemplates: {
      scriptPrompt: "Write a suspenseful, fact-grounded investigative documentary script about {topic} structured into atmospheric chapters.",
      scenePrompt: "Scene {n}: timestamp/location, moody low-key light source, architectural silhouette, minimal clue prop, slow camera drift.",
      visualPrompt: "Atmospheric low-key 3D architectural reconstruction of {location} at night, cold blue volumetric fog cut by one dim red/amber practical light, minimalist faceless silhouette, cinematic mystery mood.",
    },
    toolSetup: [
      { name: "Blender / Three.js", required: true, purpose: "Low-key architectural 3D reconstructions", installCommand: "brew install --cask blender", costNote: "Free" },
      { name: "Remotion + FFmpeg", required: true, purpose: "Timeline HUD overlays, chapter cards & audio mix", installCommand: "npm i remotion", costNote: "Free" },
    ],
    editingRules: [
      "Use clean silence beats before major twists—silence hits harder than loud risers.",
      "Display exact date/location/time subtly in corner monospace only when introducing a new timeline jump.",
      "Never sensationalize unverified rumors; distinguish confirmed facts from open theories clearly.",
    ],
    assetChecklist: ["Foggy architectural lighting preset", "Timestamp HUD overlay", "Chapter title fade card", "Dark ambient drone library"],
    qualityChecklist: [
      "Cold open establishes intrigue inside the first 10 seconds.",
      "Claims clearly separate verified record from speculation.",
      "Shadows preserve subtle detail (not crushed pure black).",
    ],
    exampleInput: "Topic: The vanishing cargo ship transponder signal of 2019 (8min, suspenseful, 16:9).",
    exampleOutput: "5-chapter documentary script, timestamp HUD sheet, low-key 3D bridge reconstruction plan.",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Atmospheric mystery title",
  "hook": "Cold open: time, location, single eerie anomaly",
  "cta": "Reflective unresolved closing line",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 10,
      "narration": "Measured, calm investigative narration",
      "onScreenText": "Timestamp / location / clue label",
      "visualDescription": "Low-key 3D scene + single practical light source",
      "cameraNotes": "Slow eerie drift / push-in / blueprint tilt",
      "sfxMusic": "Dark ambient drone / subtle mechanical click"
    }
  ]
}`,
    scriptRules: `Write like a calm, meticulous investigative storyteller.
- Open with a concrete time, place, and strange detail—never "In today's video...".
- Build tension through restrained understatement and precise clues.
- Clearly distinguish facts from theories.`,
  },
  {
    id: "sk-2d-animation",
    slug: "2d-animation",
    name: "Cinematic 2D Animation",
    tagline: "Illustrated story shorts with layered parallax backgrounds and expressive character continuity.",
    description:
      "Teaches your AI agent to plan cohesive 2D illustrated storyboards, maintain consistent character sheets, animate multiplane parallax camera moves, and pair warm expressive narration with hand-crafted sound cues.",
    categorySlug: "2d-animation",
    categoryName: "2D Animation",
    difficulty: "intermediate",
    isPremium: true,
    isFeatured: false,
    priceCents: 0,
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["2d-animation", "illustration", "parallax", "storytelling"],
    toolsRequired: ["Remotion", "SVG / Layered PNGs", "FFmpeg", "Optional Image API"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: true,
    externalApisNote: "Optional paid image API if generating custom painted layers; SVG/vector workflow is 100% free.",
    accentColor: "#A855F7",
    secondaryAccent: "#EC4899",
    previewAspect: "16:9",
    visualPattern: "2d",
    version: "1.1.0",
    versions: [
      { version: "1.1.0", date: "2026-12-03", changelog: "Added multiplane 3-layer parallax Remotion template." },
      { version: "1.0.0", date: "2026-10-14", changelog: "Initial release." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: 2d-animation
description: Build cohesive cinematic 2D illustrated story shorts with multiplane parallax depth, consistent character sheets, and emotive pacing.
when_to_use: When creating animated personal stories, fables, folklore, or warm educational explainers in illustrated 2D art direction.
---

# Cinematic 2D Animation Workflow

## Step 1 — Lock Character Turnaround Tokens
Define exact hair, clothing, silhouette, and accent color once and inject verbatim into every frame/prompt.

## Step 2 — Separate Foreground, Midground & Sky
Export layered transparent PNGs/SVGs so Remotion can drive smooth multiplane parallax drift (sky 0.2x, mid 0.6x, character 1.0x, foreground silhouette 1.4x).

## Step 3 — Subtle Living Motion
Add gentle dust motes, drifting clouds, subtle blinking, and light flickering so painted shots feel alive without expensive full frame-by-frame cel animation.`,
    styleAnalysis: {
      look: "Painterly layered 2D scenes with warm golden-hour rim light and hand-crafted atmospheric depth.",
      pacing: "Emotive lyrical beats (4–8s) giving viewers space to feel the setting.",
      colorPalette: ["#1A1025", "#3B1E4A", "#A855F7", "#F472B6", "#FDE68A"],
      typography: "Warm expressive serif title cards and minimal clean subtitles.",
      camera: "Multiplane parallax pans, soft cross-dissolves, slow zoom reveals.",
      sound: "Intimate storytelling VO, soft piano/acoustic underscore, ambient nature foley.",
    },
    promptTemplates: {
      scriptPrompt: "Write an emotionally resonant illustrated 2D story short about {topic} using vivid sensory imagery.",
      scenePrompt: "Scene {n}: foreground/midground/background layers, lighting color, character emotion, parallax drift direction.",
      visualPrompt: "Cinematic 2D painterly illustrated background of {setting}, rich atmospheric depth, warm sunset rim light, crisp layered planes suitable for parallax animation, no text.",
    },
    toolSetup: [
      { name: "Remotion", required: true, purpose: "Multiplane parallax & atmospheric particle layers", installCommand: "npm i remotion", costNote: "Free" },
      { name: "FFmpeg", required: true, purpose: "Final encode & audio mix", installCommand: "brew install ffmpeg", costNote: "Free" },
      { name: "Optional Image API", required: false, purpose: "Generates custom painted 2D background layers", installCommand: "BYOK key", costNote: "Paid per image if used" },
    ],
    editingRules: [
      "Keep character design tokens strictly identical across scenes.",
      "Add subtle particle drift (dust/rain/snow) in front of painted backgrounds.",
      "Match lighting hue shift cleanly to emotional arc.",
    ],
    assetChecklist: ["Character sheet template", "3-plane parallax wrapper component", "Ambient particle overlays", "Cross-dissolve transitions"],
    qualityChecklist: [
      "Character silhouette stays consistent across every cut.",
      "Zero awkward cut-out halos around midground characters.",
      "Warm audio ambience glues scene dissolves together.",
    ],
    exampleInput: "Topic: The watchmaker who repaired memories instead of clocks (3min, warm cinematic, 16:9).",
    exampleOutput: "Illustrated storyboard with locked character sheet, 3-layer parallax Remotion scenes, and audio cues.",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Story title",
  "hook": "Evocative opening image and sentence",
  "cta": "Poetic closing line",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 7,
      "narration": "Warm evocative narration",
      "onScreenText": "Minimal title or subtitle line",
      "visualDescription": "Sky / mid / character / foreground layers + mood light",
      "cameraNotes": "Parallax drift direction + dissolve cue",
      "sfxMusic": "Piano / rain / chime foley"
    }
  ]
}`,
    scriptRules: `Write warm, vivid, emotionally grounded visual storytelling.
- Show feelings through light, weather, and small character gestures rather than stating them bluntly.
- Design every scene as cleanly layered foreground, midground, and sky planes.`,
  },
  {
    id: "sk-faceless-shorts",
    slug: "faceless-youtube-shorts",
    name: "Faceless YouTube Shorts Engine",
    tagline: "High-retention 30–60s vertical workflow engineered for hooks, loops, and daily shipping.",
    description:
      "Complete end-to-end production system for faceless Shorts, TikTok, and Reels channels: hook scoring, seamless loop endings, 2-second visual pattern interrupts, dynamic captions, and repeatable batch templates.",
    categorySlug: "social-media",
    categoryName: "Social Media",
    difficulty: "beginner",
    isPremium: true,
    isFeatured: true,
    priceCents: 0,
    packSlug: "faceless-channel-pack",
    creatorName: "SkillReel Official",
    creatorHandle: "@skillreel",
    tags: ["shorts", "tiktok", "reels", "faceless", "retention", "batch"],
    toolsRequired: ["Remotion", "FFmpeg", "Edge-TTS / Whisper"],
    compatibleAgents: ["claude-code", "antigravity", "cursor", "codex", "generic"],
    hasPaidExternalApis: false,
    externalApisNote: "Runs completely free locally using Edge-TTS, Whisper, Remotion, and FFmpeg.",
    accentColor: "#F43F5E",
    secondaryAccent: "#FB923C",
    previewAspect: "9:16",
    visualPattern: "shorts",
    version: "1.5.0",
    versions: [
      { version: "1.5.0", date: "2026-12-18", changelog: "Added seamless loop bridge formula & 15 proven hook templates." },
      { version: "1.2.0", date: "2026-11-10", changelog: "Added batch CSV script runner for weekly scheduling." },
    ],
    downloadsCount: 0,
    ratingAvg: 0,
    ratingCount: 0,
    isSeedDemo: true,
    skillMd: `---
name: faceless-youtube-shorts
description: Produce high-retention 30–60s vertical faceless Shorts/Reels/TikToks with crisp hooks, visual resets every 2–3s, seamless loops, and safe-zone captions.
when_to_use: When shipping fast daily vertical content for YouTube Shorts, TikTok, or Instagram Reels without appearing on camera.
---

# Faceless YouTube Shorts Workflow

## Step 1 — Score 3 Hooks Before Writing
Draft 3 opening hooks under 12 words using curiosity gap, myth bust, or surprising number. Pick the punchiest visual first frame.

## Step 2 — Enforce 2–3 Second Visual Resets
Every single sentence triggers a fresh visual change (crop jump, overlay pop, B-roll swap, animated icon, color flash).

## Step 3 — Engineer a Seamless Loop
Write the final 3 words so they lead naturally back into word 1 of the hook for higher replay completion.

## Step 4 — Mobile Safe-Zone Master
Render 1080x1920 at 30fps, captions centered inside the middle-lower safe window (avoid bottom 22% UI chrome and right-edge icons).`,
    styleAnalysis: {
      look: "Punchy vertical high-contrast layouts, bold center-weighted visuals, crisp motion-graphic callouts.",
      pacing: "Zero fluff—hook resolves in <1.5s, visual change every 2–3s, seamless loop outro.",
      colorPalette: ["#09090B", "#18181B", "#F43F5E", "#FB923C", "#FFFFFF"],
      typography: "Heavy bold condensed sans captions, 2–3 words per beat, active word scale bump.",
      camera: "Snappy push-ins, whip transitions, clean split-screen comparisons.",
      sound: "Crisp fast VO (170–185 WPM), subtle trending-style beat, tight whoosh/pop accents.",
    },
    promptTemplates: {
      scriptPrompt: "Write a high-retention 45-second vertical Short about {topic} with a killer 1.5s hook, rapid visual payoffs, and a seamless loop back to the opening line.",
      scenePrompt: "Beat {n} (2–3s): spoken micro-line, bold visual reset, pop-in graphic/caption word, crisp SFX.",
      visualPrompt: "High-contrast vertical 9:16 editorial graphic background for {topic}, crisp vibrant coral/orange spotlight accent on deep obsidian canvas, unobstructed center safe zone for bold captions.",
    },
    toolSetup: [
      { name: "Node.js + Remotion", required: true, purpose: "Fast template-driven batch Shorts rendering", installCommand: "npm i remotion", costNote: "Free" },
      { name: "Edge-TTS + FFmpeg", required: true, purpose: "Free voiceover + loudness-normalized 9:16 MP4", installCommand: "pip install edge-tts && brew install ffmpeg", costNote: "Free" },
    ],
    editingRules: [
      "Cut immediately on syllable start—remove ALL silence > 0.25s.",
      "Never write filler greetings ('Hey guys', 'Welcome back').",
      "Connect the last phrase smoothly back to the opening word for replay looping.",
    ],
    assetChecklist: ["9:16 UI safe-zone overlay", "15 hook templates", "Loop-ending checklist", "Animated bold caption component"],
    qualityChecklist: [
      "First frame communicates topic clearly even on mute.",
      "No captions overlap platform Like/Comment/Description icons.",
      "Ending loops seamlessly into the opening line.",
    ],
    exampleInput: "Topic: 3 tiny pricing tricks restaurants use without you noticing (45s, energetic, Shorts).",
    exampleOutput: "12 rapid visual beats, scored hook options, seamless loop ending, and 9:16 caption JSON.",
    scriptTemplate: `Return a JSON object (wrapped in \`\`\`json ... \`\`\`) with this exact shape:
{
  "title": "Punchy Shorts title",
  "hook": "Scroll-stopping opening line (< 12 words)",
  "cta": "Seamless loop bridge line leading back into the hook",
  "scenes": [
    {
      "sceneNumber": 1,
      "durationSec": 3,
      "narration": "Fast punchy spoken line",
      "onScreenText": "2-3 BOLD WORDS",
      "visualDescription": "Clear vertical visual reset",
      "cameraNotes": "Fast push-in / snap crop / whip cut",
      "sfxMusic": "Pop / whoosh / riser cue"
    }
  ]
}`,
    scriptRules: `Write ultra-tight vertical short-form scripts optimized for retention.
- Start immediately with tension, surprise, or a concrete myth-bust (under 12 words).
- Keep EVERY scene 2–4 seconds long with a clear visual change.
- End with a line that loops seamlessly back into Scene 1.`,
  },
];
