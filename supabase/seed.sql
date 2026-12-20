-- AI Video Studio — Initial Seed Data (Phase 3)
-- Studios remain is_active = false until their end-to-end generation workflows pass verification.

insert into public.studios (slug, name, description, config, is_active)
values
  (
    'stickman',
    'Stickman Studio',
    '2D characters in cinematic 3D environments with expressive movement and story-based scenes.',
    '{"releaseTarget":"mvp","defaultDurationSeconds":60,"defaultAspectRatio":"9:16","defaultResolution":"720p"}'::jsonb,
    false
  ),
  (
    'documentary',
    'Documentary Studio',
    'Research-backed scripts, cinematic 3D scenes, data visualizations, and authoritative narration.',
    '{"releaseTarget":"mvp","defaultDurationSeconds":60,"defaultAspectRatio":"16:9","defaultResolution":"720p"}'::jsonb,
    false
  ),
  (
    'pixel-3d',
    'Pixel 3D Studio',
    'Voxel environments, pixelated characters, animated explanations, and music-synchronized editing.',
    '{"releaseTarget":"expansion","defaultDurationSeconds":60,"defaultAspectRatio":"9:16","defaultResolution":"720p"}'::jsonb,
    false
  ),
  (
    'roblox-story',
    'Roblox Story Studio',
    'Original blocky 3D character storytelling in consistent environments.',
    '{"releaseTarget":"expansion","defaultDurationSeconds":60,"defaultAspectRatio":"9:16","defaultResolution":"720p"}'::jsonb,
    false
  ),
  (
    'photorealistic-3d',
    'Photorealistic 3D Studio',
    'Realistic 3D environments, scientific visualizations, and object animations.',
    '{"releaseTarget":"expansion","defaultDurationSeconds":60,"defaultAspectRatio":"16:9","defaultResolution":"1080p"}'::jsonb,
    false
  ),
  (
    'cinematic-documentary',
    'Cinematic Documentary Studio',
    'Long-form historical storytelling with realistic multi-scene continuity.',
    '{"releaseTarget":"expansion","defaultDurationSeconds":90,"defaultAspectRatio":"16:9","defaultResolution":"1080p"}'::jsonb,
    false
  ),
  (
    '2d-animation',
    '2D Animation Studio',
    'Illustrated 2D characters, storyboards, character consistency, and animated backgrounds.',
    '{"releaseTarget":"expansion","defaultDurationSeconds":60,"defaultAspectRatio":"16:9","defaultResolution":"720p"}'::jsonb,
    false
  )
on conflict (slug) do nothing;

-- Proposed launch plans (credit allocations to be finalized against live provider pricing in Phase 9)
insert into public.plans (name, monthly_price_cents, monthly_credits, is_active, features)
values
  ('Free', 0, 0, true, '{"positioning":"Try the platform","maxResolution":"720p"}'::jsonb),
  ('Starter', 1900, 0, true, '{"positioning":"Casual creators","maxResolution":"720p"}'::jsonb),
  ('Creator', 4900, 0, true, '{"positioning":"Regular creators","maxResolution":"1080p"}'::jsonb),
  ('Pro', 9900, 0, true, '{"positioning":"Heavy creators","maxResolution":"1080p"}'::jsonb),
  ('Enterprise', 0, 0, true, '{"positioning":"Agencies and teams","custom":true}'::jsonb)
on conflict (name) do nothing;
