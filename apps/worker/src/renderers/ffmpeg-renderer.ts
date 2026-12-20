import { execFile } from "node:child_process";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import {
  buildConcatListContent,
  buildNormalizeClipArgs,
  evaluateQualityReport,
  resolveOutputDimensions,
  type RenderJobRequest,
  type RenderJobResult,
  type VideoRenderEngine,
} from "@ai-video-studio/video-engine";
import { generateVideoThumbnail, probeMediaMetadata } from "../processors/reference-media";
import { downloadObjectToFile, uploadFileToR2 } from "../storage/r2";

const execFileAsync = promisify(execFile);

/**
 * Container-based FFmpeg rendering engine executing strictly inside apps/worker.
 * Uses argument arrays with execFile (never shell strings) and cleans up temp directories.
 */
export class FfmpegVideoRenderEngine implements VideoRenderEngine {
  async render(request: RenderJobRequest): Promise<RenderJobResult> {
    if (request.clips.length === 0) {
      throw new Error("RenderJobRequest must contain at least one scene clip.");
    }

    const workDir = await fsp.mkdtemp(path.join(os.tmpdir(), `avs-render-${request.renderJobId}-`));
    const { width, height } = resolveOutputDimensions(
      request.output.aspectRatio,
      request.output.resolution,
    );
    const orderedClips = [...request.clips].sort((a, b) => a.sceneNumber - b.sceneNumber);
    const expectedDurationSeconds = orderedClips.reduce((sum, c) => sum + c.durationSeconds, 0);

    try {
      const normalizedPaths: string[] = [];
      for (const clip of orderedClips) {
        const rawPath = path.join(workDir, `raw-${clip.sceneNumber}.mp4`);
        const normPath = path.join(workDir, `norm-${clip.sceneNumber}.mp4`);
        await downloadObjectToFile(clip.storageKey, rawPath);
        await execFileAsync(
          "ffmpeg",
          buildNormalizeClipArgs({
            inputPath: rawPath,
            outputPath: normPath,
            width,
            height,
            fps: request.output.fps,
          }),
        );
        normalizedPaths.push(normPath);
      }

      const concatListPath = path.join(workDir, "concat.txt");
      await fsp.writeFile(concatListPath, buildConcatListContent(normalizedPaths), "utf8");

      const concatPath = path.join(workDir, "concat.mp4");
      await execFileAsync("ffmpeg", [
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        concatListPath,
        "-c",
        "copy",
        concatPath,
      ]);

      let currentVideoPath = concatPath;

      // Download optional narration / music
      const hasVoiceover = Boolean(request.audio.voiceoverStorageKey);
      const hasMusic = Boolean(request.audio.musicStorageKey);

      if (hasVoiceover || hasMusic) {
        const mixedPath = path.join(workDir, "mixed.mp4");
        const args = ["-y", "-i", currentVideoPath];
        let inputIdx = 1;
        let voiceIdx: number | null = null;
        let musicIdx: number | null = null;

        if (request.audio.voiceoverStorageKey) {
          const voicePath = path.join(workDir, "voice.mp3");
          await downloadObjectToFile(request.audio.voiceoverStorageKey, voicePath);
          args.push("-i", voicePath);
          voiceIdx = inputIdx++;
        }

        if (request.audio.musicStorageKey) {
          const musicPath = path.join(workDir, "music.mp3");
          await downloadObjectToFile(request.audio.musicStorageKey, musicPath);
          args.push("-stream_loop", "-1", "-i", musicPath);
          musicIdx = inputIdx++;
        }

        if (voiceIdx !== null && musicIdx !== null) {
          const musicDb = request.audio.musicVolumeDb ?? -18;
          args.push(
            "-filter_complex",
            `[${musicIdx}:a]volume=${musicDb}dB[bg];[${voiceIdx}:a][bg]amix=inputs=2:duration=first:dropout_transition=2[aout]`,
            "-map",
            "0:v:0",
            "-map",
            "[aout]",
          );
        } else {
          const singleIdx = voiceIdx ?? musicIdx ?? 1;
          args.push("-map", "0:v:0", "-map", `${singleIdx}:a:0`);
        }

        args.push(
          "-c:v",
          "copy",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          "-shortest",
          "-movflags",
          "+faststart",
          mixedPath,
        );
        await execFileAsync("ffmpeg", args);
        currentVideoPath = mixedPath;
      }

      let finalOutputPath = currentVideoPath;
      if (request.subtitles.enabled && request.subtitles.srtStorageKey) {
        const srtPath = path.join(workDir, "subtitles.srt");
        await downloadObjectToFile(request.subtitles.srtStorageKey, srtPath);
        const subtitledPath = path.join(workDir, "final.mp4");
        await execFileAsync("ffmpeg", [
          "-y",
          "-i",
          currentVideoPath,
          "-vf",
          `subtitles=${srtPath.replace(/:/g, "\\:")}`,
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-crf",
          "21",
          "-c:a",
          "copy",
          "-movflags",
          "+faststart",
          subtitledPath,
        ]);
        finalOutputPath = subtitledPath;
      }

      const thumbPath = path.join(workDir, "thumbnail.jpg");
      await generateVideoThumbnail({
        localFilePath: finalOutputPath,
        outputPath: thumbPath,
        atSeconds: Math.min(1, expectedDurationSeconds / 2),
      });

      const stats = await fsp.stat(finalOutputPath);
      const metadata = await probeMediaMetadata(finalOutputPath);

      const qualityReport = evaluateQualityReport({
        expectedDurationSeconds,
        actualDurationSeconds: metadata.durationSeconds,
        fileSizeBytes: stats.size,
        missingClipCount: 0,
        hasAudioExpected: hasVoiceover || hasMusic,
        hasAudioActual: metadata.hasAudio,
      });

      if (!qualityReport.passed) {
        throw new Error(`Quality control failed: ${qualityReport.issues.join(" ")}`);
      }

      const outputStorageKey = `users/${request.userId}/projects/${request.projectId}/exports/${request.renderJobId}.mp4`;
      const thumbnailStorageKey = `users/${request.userId}/projects/${request.projectId}/exports/${request.renderJobId}-thumb.jpg`;

      await uploadFileToR2({
        localPath: finalOutputPath,
        storageKey: outputStorageKey,
        contentType: "video/mp4",
      });
      await uploadFileToR2({
        localPath: thumbPath,
        storageKey: thumbnailStorageKey,
        contentType: "image/jpeg",
      });

      return {
        renderJobId: request.renderJobId,
        outputStorageKey,
        thumbnailStorageKey,
        durationSeconds: metadata.durationSeconds ?? expectedDurationSeconds,
        fileSizeBytes: stats.size,
        qualityReport,
      };
    } finally {
      await fsp.rm(workDir, { recursive: true, force: true }).catch(() => undefined);
    }
  }
}
