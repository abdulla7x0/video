-- =============================================================================
-- SkillReel — Initial Seed Data (Categories & Tags)
-- Run after applying supabase/migrations/202612210001_skillreel_schema.sql
-- Note: The full 11-skill seed catalog lives in apps/web/lib/skills/catalog*.ts
-- and is synced into `public.skills` by your admin sync or SQL import below.
-- =============================================================================

insert into public.categories (slug, name, description, sort_order) values
  ('3d-video', '3D Video', 'Stylized and photorealistic 3D storytelling.', 1),
  ('documentary', 'Documentary', 'Visual explainers and moody investigative docs.', 2),
  ('2d-animation', '2D Animation', 'Illustrated shorts and parallax worlds.', 3),
  ('social-media', 'Social Media', 'High-retention Shorts, TikToks, and Reels.', 4),
  ('video-editing', 'Video Editing', 'Transcription, cuts, audio, and captions.', 5),
  ('research-creative-tools', 'Research & Creative Tools', 'Reference teardowns and storyboards.', 6),
  ('technical-skills', 'Technical Skills', 'Three.js, Blender, and render pipelines.', 7)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;

insert into public.tags (slug, name) values
  ('3d', '3D'),
  ('stickman', 'Stickman'),
  ('storytelling', 'Storytelling'),
  ('documentary', 'Documentary'),
  ('explainer', 'Explainer'),
  ('voxel', 'Voxel'),
  ('blender', 'Blender'),
  ('threejs', 'Three.js'),
  ('remotion', 'Remotion'),
  ('ffmpeg', 'FFmpeg'),
  ('whisper', 'Whisper'),
  ('captions', 'Captions'),
  ('shorts', 'Shorts'),
  ('faceless', 'Faceless'),
  ('analysis', 'Analysis'),
  ('storyboard', 'Storyboard'),
  ('2d-animation', '2D Animation')
on conflict (slug) do nothing;
