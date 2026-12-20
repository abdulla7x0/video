-- =============================================================================
-- AI Video Skills Platform — Canonical Phase 3 Seed Data
-- Seeds the 8 skill categories + 10 original launch skills (4 Free + 6 Premium)
-- + published v1.0.0 skill_versions + skill_requirements.
-- =============================================================================

insert into public.skill_categories (slug, name, description, sort_order) values
  ('3d-animation', '3D animation', 'Stylized and realistic 3D storytelling.', 1),
  ('educational', 'Educational', 'Clear visual explainers and science deep dives.', 2),
  ('gaming', 'Gaming', 'Original stylized gaming-inspired stories.', 3),
  ('facts', 'Facts', 'Fast-paced verified fact shorts.', 4),
  ('documentary', 'Documentary', 'History, mystery, and investigative storytelling.', 5),
  ('2d-animation', '2D animation', 'Illustrated emotional narrative videos.', 6),
  ('marketing', 'Marketing', 'Product showcase and launch reels.', 7),
  ('youtube', 'YouTube', 'Long-form structured educational lessons.', 8)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;

-- Helper block to upsert each launch skill + v1.0.0 published version
do $$
declare
  rec record;
  v_cat_id uuid;
  v_skill_id uuid;
  v_ver_id uuid;
begin
  for rec in
    select * from (values
      ('stickman-explainer', 'Stickman Explainer', '3d-animation', 'short_form', '9:16', array['30s','60s','90s'], 'free',
        'Minimalist 2D stickman storytelling inside atmospheric 3D worlds.',
        'Turns psychology, finance, and everyday ideas into visual metaphors starring expressive stick-figure characters.'),
      ('human-body-explainer', 'Human Body Explainer', 'educational', 'short_form', '9:16', array['30s','60s','90s'], 'free',
        'Clear, scientifically grounded anatomical and health explainers.',
        'Structures curious biology and health questions into visual cause-and-effect cutaway sequences.'),
      ('gaming-story-shorts', 'Gaming Story Shorts', 'gaming', 'short_form', '9:16', array['30s','60s','90s'], 'free',
        'Fast-paced original blocky/stylized stories built for short-form twists.',
        'Creates original stylized gaming-inspired narratives with sharp hooks and twists—zero protected IP.'),
      ('interesting-facts-shorts', 'Interesting Facts Shorts', 'facts', 'short_form', '9:16', array['15s','30s','60s'], 'free',
        'Crisp high-retention vertical facts engineered with clean pacing and captions.',
        'Produces tight curiosity-driven fact shorts featuring instant hooks and synced bold captions.'),
      ('cinematic-history-documentary', 'Cinematic History Documentary', 'documentary', 'long_form', '16:9', array['5min','10min','15min','20min'], 'premium',
        'Chaptered historical storytelling with grounded lighting and authoritative narration.',
        'Orchestrates long-form historical documentaries with batched scene generation and ducked cinematic music.'),
      ('mystery-and-investigation', 'Mystery and Investigation', 'documentary', 'long_form', '16:9', array['5min','10min','15min','20min'], 'premium',
        'Atmospheric low-key reconstructions, timeline clues, and suspenseful pacing.',
        'Guides long-form investigative narratives through eerie cold opens and fact-vs-theory clarity.'),
      ('emotional-storytelling', 'Emotional Storytelling', '2d-animation', 'long_form', '16:9', array['5min','10min','15min'], 'premium',
        'Illustrated 2D narratives with cohesive character sheets and emotive pacing.',
        'Creates warm, story-driven 2D animated videos with locked character continuity.'),
      ('realistic-science-explainer', 'Realistic Science Explainer', '3d-animation', 'long_form', '16:9', array['5min','10min','15min'], 'premium',
        'Precision PBR-inspired science and engineering deep dives.',
        'Structures technical explanations progressing from exterior silhouette to internal cutaway mechanics.'),
      ('product-showcase', 'Product Showcase', 'marketing', 'short_form', '9:16', array['15s','30s','60s'], 'premium',
        'Clean studio-lit product launch reels with crisp value callouts.',
        'Turns product benefits and user-supplied references into sleek vertical showcase clips.'),
      ('long-form-educational-video', 'Long-form Educational Video', 'youtube', 'long_form', '16:9', array['5min','10min','15min','20min'], 'premium',
        'Structured YouTube lessons built for clarity, chapters, and retention.',
        'Transforms dense topics into well-paced 5–20 minute lessons with chapters and configurable captions.')
    ) as t(slug, title, cat_slug, format, aspect_ratio, durations, access_level, tagline, description)
  loop
    select id into v_cat_id from public.skill_categories where slug = rec.cat_slug;

    insert into public.skills (
      slug, title, category_id, format, aspect_ratio, supported_durations,
      access_level, status, tagline, description
    ) values (
      rec.slug, rec.title, v_cat_id, rec.format, rec.aspect_ratio, rec.durations,
      rec.access_level, 'published', rec.tagline, rec.description
    )
    on conflict (slug) do update set
      title = excluded.title,
      access_level = excluded.access_level,
      format = excluded.format,
      status = 'published'
    returning id into v_skill_id;

    insert into public.skill_versions (
      skill_id, version, manifest, is_published, published_at
    ) values (
      v_skill_id, '1.0.0',
      jsonb_build_object(
        'slug', rec.slug,
        'format', rec.format,
        'aspectRatio', rec.aspect_ratio,
        'executionMode', 'declarative_allowlisted'
      ),
      true, now()
    )
    on conflict (skill_id, version) do update set is_published = true
    returning id into v_ver_id;

    update public.skills set current_version_id = v_ver_id where id = v_skill_id;

    insert into public.skill_requirements (skill_version_id, provider, capability, required, notes)
    values
      (v_ver_id, 'fal', 'video', true, 'Primary image/video generation adapter'),
      (v_ver_id, 'elevenlabs', 'tts', false, 'Expressive narration adapter (or choose Google Cloud TTS)')
    on conflict do nothing;
  end loop;
end $$;
