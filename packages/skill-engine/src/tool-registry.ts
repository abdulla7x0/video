/**
 * Allowlisted platform-owned operations that declarative skills may request.
 * Uploaded skill packages are NEVER allowed to run shell commands, JS eval, or unlisted tools.
 */
export const ALLOWED_PLATFORM_TOOLS = new Set<string>([
  "llm.research",
  "llm.script",
  "llm.storyboard",
  "media.generate_image",
  "media.generate_video",
  "audio.synthesize_tts",
  "audio.attach_music",
  "audio.attach_sfx",
  "worker.ffmpeg_render",
  "worker.quality_check",
]);

export function isAllowlistedTool(toolName: string): boolean {
  return ALLOWED_PLATFORM_TOOLS.has(toolName);
}

export function assertAllowlistedTools(toolNames: readonly string[]): void {
  const disallowed = toolNames.filter((t) => !isAllowlistedTool(t));
  if (disallowed.length > 0) {
    throw new Error(
      `Disallowed tool(s) requested by skill package: ${disallowed.join(", ")}. Only platform-allowlisted operations are permitted.`,
    );
  }
}
