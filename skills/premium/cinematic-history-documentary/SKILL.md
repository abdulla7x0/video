# Cinematic History Documentary (v1.0.0)

Declarative hosted workflow for long-form historical documentaries (16:9, 5–20 minutes) with chaptered structure and scene batching.

1. Run research & chronological fact outline before scriptwriting.
2. Divide narrative into clear chapters with cold open, context, turning points, and resolution.
3. Generate storyboard scenes in recoverable batches (`defaultBatchSize: 6`).
4. Synthesize multi-segment narration via ElevenLabs or Google Cloud TTS — never silently switch providers on failure.
5. Mix narration, ducked cinematic underscore, and restrained ambient SFX before running FFmpeg QC and exporting MP4.
