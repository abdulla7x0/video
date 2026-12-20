export type VideoFormat = "short_form" | "long_form";

export interface FormatExecutionProfile {
  format: VideoFormat;
  aspectRatio: "9:16" | "16:9";
  minDurationSeconds: number;
  maxDurationSeconds: number;
  usesChapters: boolean;
  defaultCaptions: "prominent" | "configurable";
  maxScenesPerBatch: number;
  targetSecondsPerScene: number;
  pacingProfile: "fast_hook" | "narrative_chapters";
}

export const FORMAT_EXECUTION_PROFILES: Readonly<Record<VideoFormat, FormatExecutionProfile>> = {
  short_form: {
    format: "short_form",
    aspectRatio: "9:16",
    minDurationSeconds: 15,
    maxDurationSeconds: 90,
    usesChapters: false,
    defaultCaptions: "prominent",
    maxScenesPerBatch: 12,
    targetSecondsPerScene: 5,
    pacingProfile: "fast_hook",
  },
  long_form: {
    format: "long_form",
    aspectRatio: "16:9",
    minDurationSeconds: 300,
    maxDurationSeconds: 1200,
    usesChapters: true,
    defaultCaptions: "configurable",
    maxScenesPerBatch: 6,
    targetSecondsPerScene: 12,
    pacingProfile: "narrative_chapters",
  },
};

export function getExecutionProfile(format: VideoFormat): FormatExecutionProfile {
  return FORMAT_EXECUTION_PROFILES[format];
}

export function validateDurationForFormat(format: VideoFormat, durationSeconds: number): {
  valid: boolean;
  reason?: string;
} {
  const profile = getExecutionProfile(format);
  if (durationSeconds < profile.minDurationSeconds || durationSeconds > profile.maxDurationSeconds) {
    return {
      valid: false,
      reason: `${format} duration must be between ${profile.minDurationSeconds}s and ${profile.maxDurationSeconds}s.`,
    };
  }
  return { valid: true };
}
