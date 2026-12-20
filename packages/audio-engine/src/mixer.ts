import { findMissingNarrationSegments } from "./manager";
import type { AudioMixInputs, AudioQcInput, AudioQcReport } from "./types";

/**
 * Builds a safe, shell-free FFmpeg argument array mixing separate
 * narration, background music (with sidechain ducking & fade-out), and SFX stems.
 */
export function buildAudioMixArgs(input: AudioMixInputs): string[] {
  const targetLufs = input.targetLufs ?? -14;
  const musicVol = input.musicVolume ?? 0.14;
  const sfxPaths = input.sfxPaths ?? [];

  const args: string[] = ["-y", "-i", input.narrationPath];
  const filterParts: string[] = [];
  const mixInputs: string[] = ["[0:a]"];

  let nextIdx = 1;
  if (input.musicPath) {
    args.push("-stream_loop", "-1", "-i", input.musicPath);
    const musicLabel = `[${nextIdx}:a]`;
    nextIdx += 1;
    const fadeOut =
      input.totalDurationSeconds && input.fadeOutSeconds
        ? `,afade=t=out:st=${Math.max(0, input.totalDurationSeconds - input.fadeOutSeconds)}:d=${input.fadeOutSeconds}`
        : "";
    filterParts.push(
      `${musicLabel}volume=${musicVol}${fadeOut}[bg]`,
      `[0:a][bg]sidechaincompress=threshold=0.05:ratio=6:attack=20:release=300[ducked]`,
    );
    mixInputs.push("[ducked]");
  }

  for (let i = 0; i < sfxPaths.length; i++) {
    const sfxPath = sfxPaths[i]!;
    args.push("-i", sfxPath);
    mixInputs.push(`[${nextIdx}:a]`);
    nextIdx += 1;
  }

  if (mixInputs.length === 1) {
    args.push("-af", `loudnorm=I=${targetLufs}:TP=-1.5:LRA=11`);
    if (input.sampleRateHz) {
      args.push("-ar", String(input.sampleRateHz));
    }
    args.push(input.outputPath);
    return args;
  }

  filterParts.push(
    `${mixInputs.join("")}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=2,loudnorm=I=${targetLufs}:TP=-1.5:LRA=11[out]`,
  );

  args.push("-filter_complex", filterParts.join(";"), "-map", "[out]");
  if (input.sampleRateHz) {
    args.push("-ar", String(input.sampleRateHz));
  }
  args.push(input.outputPath);
  return args;
}

/**
 * Checks missing narration segments, integrated loudness (-14 LUFS ± 2.0),
 * peak clipping (< -1.0 dBTP), and optional duration drift.
 */
export function runAudioQualityChecks(input: AudioQcInput): AudioQcReport {
  const issues: string[] = [];
  const missingSegments = findMissingNarrationSegments(
    input.expectedSegments,
    input.completedSegments,
  );

  if (missingSegments.length > 0) {
    issues.push(`Missing narration segment(s): ${missingSegments.join(", ")}.`);
  }
  if (input.integratedLufs < -16.5 || input.integratedLufs > -11.5) {
    issues.push(`Integrated loudness ${input.integratedLufs} LUFS is outside target -14 ± 2.5 LUFS.`);
  }
  if (input.truePeakDbtp > -1.0) {
    issues.push(`True peak ${input.truePeakDbtp} dBTP exceeds safe ceiling (-1.0 dBTP).`);
  }
  if (
    input.targetDurationSeconds !== undefined &&
    input.actualDurationSeconds !== undefined &&
    Math.abs(input.actualDurationSeconds - input.targetDurationSeconds) > 3
  ) {
    issues.push(
      `Duration drift exceeds 3s (expected ${input.targetDurationSeconds}s, got ${input.actualDurationSeconds}s).`,
    );
  }

  return {
    passed: issues.length === 0,
    missingSegments,
    issues,
  };
}
