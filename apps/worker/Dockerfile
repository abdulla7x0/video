# AI Video Studio — Dedicated Worker Container (FFmpeg + Async Orchestration)
# Full FFmpeg pipeline and queue consumer are implemented in Phases 7-8.

FROM node:20-bookworm-slim AS base

RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/worker ./apps/worker

RUN npm install --omit=optional \
  && npm run build --workspace=@ai-video-studio/shared-types \
  && npm run build --workspace=@ai-video-studio/validation \
  && npm run build --workspace=@ai-video-studio/ai-providers \
  && npm run build --workspace=@ai-video-studio/ai-orchestrator \
  && npm run build --workspace=@ai-video-studio/video-engine \
  && npm run build --workspace=@ai-video-studio/worker

CMD ["node", "apps/worker/dist/index.js"]
