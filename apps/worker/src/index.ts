import { getEnvReadinessReport, validateServerEnv } from "@ai-video-studio/validation";

/**
 * AI Video Studio — Dedicated Worker Entrypoint (Phase 1 Foundation)
 *
 * This worker runs separately from Next.js API routes so long-running AI orchestration
 * (Phase 7) and FFmpeg rendering (Phase 8) execute inside a dedicated container.
 */
function bootstrap(): void {
  const env = validateServerEnv(process.env);
  const readiness = getEnvReadinessReport(env);

  console.info(
    JSON.stringify({
      service: "ai-video-studio-worker",
      phase: 1,
      status: "scaffold_ready",
      nodeEnv: readiness.nodeEnv,
      configuredGroups: readiness.groups,
      note: "Queue consumers and FFmpeg renderers are scheduled for Phases 7-8.",
    }),
  );
}

bootstrap();
