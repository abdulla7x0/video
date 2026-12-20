# VoxCPM2 Dedicated GPU Service & Deployment Guide

> **Important:** `openbmb/VoxCPM2` weights and code are licensed under **Apache-2.0** (commercial use permitted), but **free weights do not mean free hosted generation**. GPU hosting costs real money and must be measured and mapped to platform credits before launch.

- Official repository: https://github.com/OpenBMB/VoxCPM
- Model card: https://huggingface.co/openbmb/VoxCPM2
- Adapter: `packages/audio-engine/src/adapters/voxcpm.ts`

## 1. Runtime Requirements (Separate GPU Service Only)
**Do NOT run VoxCPM2 inference inside the Next.js web server.** Deploy it as an isolated internal GPU worker service.

Per the official VoxCPM2 requirements:
- Python **3.10–3.12**
- PyTorch **2.5+**
- CUDA **12+** (compatible NVIDIA GPU)
- Configurable model version (`VOXCPM_MODEL_VERSION=openbmb/VoxCPM2`)
- Target sample rate: **48 kHz**

## 2. Two Supported Deployment Modes

| Mode | Who Pays GPU? | Auth | Platform Credits |
| --- | --- | --- | --- |
| `platform_hosted` | Platform pays GPU host | `VOXCPM_INTERNAL_AUTH_TOKEN` (private internal network / Bearer auth) | Metered GPU seconds mapped to platform credits |
| `user_owned` | User pays their own GPU host | User-supplied HTTPS URL + optional Bearer token encrypted in `user_provider_connections` | `0` external TTS credits charged by platform |

Never expose internal `platform_hosted` inference endpoints publicly without authentication.

## 3. Standard Internal Inference API Contract (`standard_json`)

- **`GET /health`** — Lightweight readiness check returning `{ "ok": true, "model_version": "openbmb/VoxCPM2" }`.
- **`POST /v1/tts/synthesize`** (`Authorization: Bearer <VOXCPM_INTERNAL_AUTH_TOKEN>`)
  - Request JSON:
    - `model_version` (string)
    - `text` (string)
    - `voice_id` (string)
    - `language` (ISO code, e.g., `en`, `ar`, `hi`)
    - `sample_rate_hz` (default `48000`)
    - `speaking_rate` (number)
    - `voice_description` (optional natural-language voice design prompt)
    - `delivery_instruction` (optional emotion/pacing guidance)
    - `reference_audio_base64` / `reference_audio_mime` (optional authorized voice cloning)
    - `voice_cloning_consent_confirmed` (`true` required when cloning)
  - Response: either `audio/wav` bytes (with optional `x-voxcpm-gpu-seconds` and `x-voxcpm-sample-rate` headers) or JSON `{ "audio_base64": "...", "sample_rate_hz": 48000, "gpu_seconds": 1.24, "model_version": "openbmb/VoxCPM2" }`.

User-owned endpoints also support `openai_compatible` (`/v1/models`, `/v1/audio/speech`) and `gradio_api` (`/config`, `/api/predict`) without pretending those contracts expose unsupported cloning/voice-design controls.

## 4. Production Benchmark Gate (Before Making Default)
Benchmark against **ElevenLabs** on production GPU hardware before promoting VoxCPM2 as the default voice engine:
1. VRAM usage and cold-start time
2. Latency / Real-Time Factor (RTF) for short-form (30–60s) and long-form (10m) scripts
3. Concurrent request throughput under `VOXCPM_MAX_CONCURRENCY`
4. Audio quality listening test for **English**, **Arabic**, and **Hindi** narration
5. Cross-scene voice consistency over 10+ scenes
6. Measured GPU cost per finished audio minute → update `DEFAULT_CREDITS_PER_GPU_SEC` and `/api/v1/studio/estimate`

## 5. Voice Cloning Consent & Safety
- Reference audio cloning is rejected (`VOICE_CLONING_CONSENT_REQUIRED`) unless the caller explicitly confirms ownership or authorization.
- Never allow unauthorized impersonation.
- Never silently switch from VoxCPM2 to ElevenLabs / Google Cloud TTS on failure (`ProviderFailureNoFallbackError`).
