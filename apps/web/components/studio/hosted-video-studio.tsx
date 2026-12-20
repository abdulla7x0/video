"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Film,
  KeyRound,
  Layers,
  Loader2,
  Mic,
  Music,
  RefreshCw,
  Subtitles,
  Wallet,
} from "lucide-react";
import { LaunchSkillPreview } from "@/components/skills/launch-skill-card";
import {
  DEFAULT_VOXCPM_SETTINGS,
  VoxCpmSettingsPanel,
  type VoxCpmStudioSettings,
} from "@/components/audio/voxcpm-settings-panel";
import { getLaunchSkillBySlug, LAUNCH_SKILLS } from "@/lib/skills/launch-catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

interface StudioSceneDraft {
  number: number;
  durationSec: number;
  script: string;
  visualPrompt: string;
  voiceLabel: string;
  status: "draft" | "queued";
}

type StudioTtsChoice = "elevenlabs" | "google_tts" | "voxcpm_hosted" | "voxcpm_own";

interface EstimateResult {
  sceneCount: number;
  batches: number;
  audioSampleRateHz?: number;
  platformCredits: {
    estimated: number;
    renderCredits?: number;
    voxCpmGpuCredits?: number;
    estimatedGpuSeconds?: number;
    note: string;
  };
  externalProviderCosts: {
    estimatedTotalUsd: number;
    visualsUsd: number;
    ttsUsd: number;
    ttsProvider: string;
    note: string;
  };
}

export function HostedVideoStudio({ initialSkillSlug }: { initialSkillSlug?: string }) {
  const { showToast } = useToast();
  const [skillSlug, setSkillSlug] = useState(
    initialSkillSlug && getLaunchSkillBySlug(initialSkillSlug)
      ? initialSkillSlug
      : LAUNCH_SKILLS[0]!.slug,
  );
  const [idea, setIdea] = useState("");
  const [durationSeconds, setDurationSeconds] = useState(60);
  const [language, setLanguage] = useState("English");
  const [ttsProvider, setTtsProvider] = useState<StudioTtsChoice>("elevenlabs");
  const [voxSettings, setVoxSettings] = useState<VoxCpmStudioSettings>(DEFAULT_VOXCPM_SETTINGS);
  const [autoPickNote, setAutoPickNote] = useState<string | null>(null);
  const [resolution, setResolution] = useState<"720p" | "1080p">("1080p");
  const [captions, setCaptions] = useState(true);
  const [musicMood, setMusicMood] = useState("cinematic");

  const [connections, setConnections] = useState<Record<string, string>>({});
  const [estimate, setEstimate] = useState<EstimateResult | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [scenes, setScenes] = useState<StudioSceneDraft[]>([]);
  const [activeScene, setActiveScene] = useState<number>(1);
  const [notice, setNotice] = useState<string | null>(null);

  const skill = getLaunchSkillBySlug(skillSlug) ?? LAUNCH_SKILLS[0]!;

  useEffect(() => {
    setDurationSeconds(skill.format === "short_form" ? 60 : 600);
  }, [skill.format]);

  useEffect(() => {
    fetch("/api/v1/connections")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const map: Record<string, string> = {};
        for (const row of data?.connections ?? []) map[row.provider] = row.status;
        setConnections(map);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setEstimating(true);
    fetch("/api/v1/studio/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skillSlug: skill.slug, durationSeconds, ttsProvider, resolution }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setEstimate(data))
      .finally(() => setEstimating(false));
  }, [skill.slug, durationSeconds, ttsProvider, resolution]);

  const buildDraftPlan = () => {
    if (!idea.trim()) {
      setNotice("Enter your video idea first.");
      return;
    }
    setNotice(null);
    const count = Math.min(estimate?.sceneCount ?? 6, 12);
    const secEach = Math.max(3, Math.round(durationSeconds / count));
    const voiceLabel =
      ttsProvider === "voxcpm_hosted" || ttsProvider === "voxcpm_own"
        ? `VoxCPM2 (${voxSettings.voiceMode === "clone" ? "Cloned" : "Designed"}, ${voxSettings.languageCode.toUpperCase()})`
        : ttsProvider === "elevenlabs"
          ? "ElevenLabs (locked voice)"
          : "Google Cloud TTS (locked voice)";
    const draft: StudioSceneDraft[] = Array.from({ length: count }, (_, idx) => ({
      number: idx + 1,
      durationSec: secEach,
      script:
        idx === 0
          ? `Opening hook introducing: ${idea.trim()}`
          : idx === count - 1
            ? `Closing takeaway and clean wrap-up for: ${idea.trim()}`
            : `Scene ${idx + 1} developing the story in ${skill.title} style.`,
      visualPrompt: `${skill.title} visual scene ${idx + 1} (${skill.aspectRatio}) depicting: ${idea.trim()}`,
      voiceLabel,
      status: "draft",
    }));
    setScenes(draft);
    setActiveScene(1);
    showToast(`Drafted ${draft.length}-scene storyboard layout`);
  };

  const handleAutoSelectVoice = () => {
    const isVoxOwnOk = connections.voxcpm === "connected";
    const isElOk = connections.elevenlabs === "connected";
    const isGoogleOk = connections.google_tts === "connected";
    if (isVoxOwnOk) {
      setTtsProvider("voxcpm_own");
      setVoxSettings((s) => ({ ...s, deploymentMode: "user_owned" }));
      setAutoPickNote("Recommended VoxCPM2 (Own endpoint) — connected, 48 kHz, billed directly to your GPU host.");
    } else if (isElOk) {
      setTtsProvider("elevenlabs");
      setAutoPickNote("Recommended ElevenLabs — connected baseline for expressive narration.");
    } else if (isGoogleOk) {
      setTtsProvider("google_tts");
      setAutoPickNote("Recommended Google Cloud TTS — connected fast multilingual option.");
    } else {
      setTtsProvider("voxcpm_hosted");
      setVoxSettings((s) => ({ ...s, deploymentMode: "platform_hosted" }));
      setAutoPickNote("Suggested VoxCPM2 (Platform-hosted) — open-weight 48 kHz option (uses metered GPU credits once worker is live).");
    }
  };

  const falOk = connections.fal === "connected";
  const isVoxCpm = ttsProvider === "voxcpm_hosted" || ttsProvider === "voxcpm_own";
  const ttsOk =
    ttsProvider === "voxcpm_own"
      ? connections.voxcpm === "connected"
      : ttsProvider === "voxcpm_hosted"
        ? true // Uses platform-managed GPU worker (not user API key)
        : connections[ttsProvider] === "connected";
  const currentScene = scenes.find((s) => s.number === activeScene) ?? scenes[0];

  return (
    <div className="mx-auto max-w-content px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
            Video Creation Studio
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose a skill, connect your providers, review separate cost estimates, and edit scene-by-scene.
          </p>
        </div>
        <Link
          href="/connections"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-2 text-xs font-medium text-foreground hover:border-primary/50"
        >
          <KeyRound className="h-3.5 w-3.5 text-primary" />
          Manage AI Connections
        </Link>
      </div>

      {/* 3-AREA STUDIO LAYOUT */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* LEFT — Settings, Skill, Providers & Voice */}
        <aside className="space-y-4 lg:col-span-3">
          <Card className="bg-surface">
            <CardContent className="space-y-4 p-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-primary" /> Skill
                </label>
                <select
                  value={skillSlug}
                  onChange={(e) => setSkillSlug(e.target.value)}
                  className="h-9 w-full rounded-[10px] border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  {LAUNCH_SKILLS.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.title} ({s.accessLevel === "free" ? "Free" : "Premium"})
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{skill.aspectRatio} · {skill.format === "short_form" ? "Shorts" : "Long-form"}</span>
                  {skill.accessLevel === "premium" ? <Badge variant="pro">Premium</Badge> : <Badge variant="success">Free</Badge>}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Duration</label>
                <select
                  value={durationSeconds}
                  onChange={(e) => setDurationSeconds(Number(e.target.value))}
                  className="h-9 w-full rounded-[10px] border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  {skill.format === "short_form" ? (
                    <>
                      <option value={15}>15 seconds</option>
                      <option value={30}>30 seconds</option>
                      <option value={60}>60 seconds</option>
                      <option value={90}>90 seconds</option>
                    </>
                  ) : (
                    <>
                      <option value={300}>5 minutes</option>
                      <option value={600}>10 minutes</option>
                      <option value={900}>15 minutes</option>
                      <option value={1200}>20 minutes</option>
                    </>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-medium text-foreground">Language</label>
                  <Input value={language} onChange={(e) => setLanguage(e.target.value)} className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-foreground">Resolution</label>
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value as "720p" | "1080p")}
                    className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs text-foreground"
                  >
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-border pt-3">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-foreground flex items-center gap-1.5">
                    <Mic className="h-3.5 w-3.5 text-primary" /> Narration Provider
                  </label>
                  <button
                    type="button"
                    onClick={handleAutoSelectVoice}
                    className="text-[10px] font-medium text-primary hover:underline"
                  >
                    Auto-select
                  </button>
                </div>
                <select
                  value={ttsProvider}
                  onChange={(e) => {
                    const next = e.target.value as StudioTtsChoice;
                    setTtsProvider(next);
                    setAutoPickNote(null);
                    if (next === "voxcpm_hosted") {
                      setVoxSettings((s) => ({ ...s, deploymentMode: "platform_hosted" }));
                    } else if (next === "voxcpm_own") {
                      setVoxSettings((s) => ({ ...s, deploymentMode: "user_owned" }));
                    }
                  }}
                  className="h-9 w-full rounded-[10px] border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="voxcpm_hosted">VoxCPM2 (Platform-hosted · 48 kHz)</option>
                  <option value="voxcpm_own">VoxCPM2 (Own HTTPS endpoint)</option>
                  <option value="elevenlabs">ElevenLabs (Commercial API)</option>
                  <option value="google_tts">Google Cloud TTS (Multilingual)</option>
                </select>
                {autoPickNote ? (
                  <p className="text-[10px] leading-snug text-muted-foreground">{autoPickNote}</p>
                ) : null}
              </div>

              {isVoxCpm ? (
                <VoxCpmSettingsPanel
                  value={voxSettings}
                  onChange={setVoxSettings}
                  onPreviewNotice={(msg) => showToast(msg, "info")}
                />
              ) : null}

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Music className="h-3.5 w-3.5 text-primary" /> Music Mood
                </label>
                <select
                  value={musicMood}
                  onChange={(e) => setMusicMood(e.target.value)}
                  className="h-9 w-full rounded-[10px] border border-border bg-background px-2.5 text-xs text-foreground"
                >
                  <option value="cinematic">Cinematic underscore</option>
                  <option value="ambient">Subtle ambient</option>
                  <option value="energetic">Upbeat / energetic</option>
                  <option value="none">No music</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={captions}
                  onChange={(e) => setCaptions(e.target.checked)}
                  className="accent-primary"
                />
                <Subtitles className="h-3.5 w-3.5 text-muted-foreground" />
                Burn synced captions
              </label>

              {/* Connection status pills */}
              <div className="space-y-1.5 border-t border-border pt-3 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">fal.ai visuals</span>
                  {falOk ? (
                    <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="h-3 w-3" /> Ready</span>
                  ) : (
                    <Link href="/connections" className="inline-flex items-center gap-1 text-warning hover:underline"><AlertCircle className="h-3 w-3" /> Connect</Link>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    {ttsProvider === "voxcpm_hosted"
                      ? "VoxCPM2 GPU worker"
                      : ttsProvider === "voxcpm_own"
                        ? "VoxCPM2 (Own endpoint)"
                        : ttsProvider === "elevenlabs"
                          ? "ElevenLabs"
                          : "Google TTS"}
                  </span>
                  {ttsProvider === "voxcpm_hosted" ? (
                    <span className="text-[10px] text-muted-foreground">Platform GPU (credits)</span>
                  ) : ttsOk ? (
                    <span className="inline-flex items-center gap-1 text-success"><CheckCircle2 className="h-3 w-3" /> Ready</span>
                  ) : (
                    <Link href="/connections" className="inline-flex items-center gap-1 text-warning hover:underline"><AlertCircle className="h-3 w-3" /> Connect</Link>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* SEPARATE COST ESTIMATES (Flow A vs Flow B) */}
          <Card className="bg-surface border-border">
            <CardContent className="space-y-3 p-4 text-[11px]">
              <div className="font-semibold text-foreground flex items-center justify-between">
                <span>Preliminary estimates</span>
                {estimating ? <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" /> : null}
              </div>

              <div className="rounded-lg border border-pro/30 bg-pro/10 p-2.5 space-y-0.5">
                <div className="flex items-center justify-between font-semibold text-pro">
                  <span className="inline-flex items-center gap-1"><Crown className="h-3 w-3" /> Platform credits</span>
                  <span>~{estimate?.platformCredits.estimated ?? "—"}</span>
                </div>
                <p className="text-muted-foreground">
                  {estimate?.platformCredits.voxCpmGpuCredits
                    ? `Render ${estimate.platformCredits.renderCredits} + VoxCPM2 GPU ~${estimate.platformCredits.voxCpmGpuCredits} (~${estimate.platformCredits.estimatedGpuSeconds}s GPU) · 48 kHz.`
                    : "Worker render & R2 storage."}
                </p>
              </div>

              <div className="rounded-lg border border-primary/30 bg-primary/10 p-2.5 space-y-0.5">
                <div className="flex items-center justify-between font-semibold text-primary">
                  <span className="inline-flex items-center gap-1"><Wallet className="h-3 w-3" /> External APIs</span>
                  <span>~${estimate?.externalProviderCosts.estimatedTotalUsd ?? "—"}</span>
                </div>
                <p className="text-muted-foreground">
                  {ttsProvider === "voxcpm_own"
                    ? `Visuals ~$${estimate?.externalProviderCosts.visualsUsd ?? "—"} · VoxCPM2 paid to your own GPU host.`
                    : ttsProvider === "voxcpm_hosted"
                      ? `Visuals ~$${estimate?.externalProviderCosts.visualsUsd ?? "—"} · Narration metered via platform credits above.`
                      : `Visuals ~$${estimate?.externalProviderCosts.visualsUsd ?? "—"} · TTS ~$${estimate?.externalProviderCosts.ttsUsd ?? "—"} (billed to your own accounts).`}
                </p>
              </div>
              {estimate ? (
                <p className="text-muted-foreground">
                  {estimate.sceneCount} scenes across {estimate.batches} recoverable batch{estimate.batches === 1 ? "" : "es"}.
                </p>
              ) : null}
            </CardContent>
          </Card>
        </aside>

        {/* CENTER — Preview Stage & Idea / Script */}
        <section className="space-y-4 lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <LaunchSkillPreview skill={skill} className="h-56 w-full sm:h-72" />
            <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-xs">
              <span className="font-medium text-foreground">
                {currentScene ? `Scene ${currentScene.number} preview (${currentScene.durationSec}s)` : `${skill.title} stage`}
              </span>
              <span className="font-mono text-muted-foreground">{skill.aspectRatio} · {resolution}</span>
            </div>
          </div>

          <Card className="bg-surface">
            <CardContent className="space-y-3 p-4">
              <label className="text-xs font-semibold text-foreground">Video topic or idea</label>
              <textarea
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                rows={3}
                placeholder={skill.examplePrompt}
                className="w-full rounded-[10px] border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              {notice ? <p className="text-xs text-warning">{notice}</p> : null}
              <div className="flex flex-wrap gap-2">
                <Button variant="accent" onClick={buildDraftPlan}>
                  <Film className="mr-2 h-4 w-4" />
                  Plan storyboard draft
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    showToast(
                      "Hosted MP4 generation requires live Supabase, Redis/BullMQ worker, and connected provider keys (Phase 7+).",
                      "info",
                    )
                  }
                >
                  Generate video
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Draft planning runs locally in your UI. Live video generation stays disabled until real provider accounts and the dedicated FFmpeg worker are provisioned.
              </p>
            </CardContent>
          </Card>

          {currentScene ? (
            <Card className="bg-surface">
              <CardContent className="space-y-2.5 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Edit Scene {currentScene.number}</span>
                  <button
                    type="button"
                    onClick={() => showToast(`Scene ${currentScene.number} marked for retry once worker is connected.`, "info")}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-raised px-2 py-1 text-[11px] font-medium text-foreground hover:border-primary/40"
                  >
                    <RefreshCw className="h-3 w-3" /> Regenerate scene
                  </button>
                </div>
                <textarea
                  value={currentScene.script}
                  onChange={(e) =>
                    setScenes((prev) =>
                      prev.map((s) => (s.number === currentScene.number ? { ...s, script: e.target.value } : s)),
                    )
                  }
                  rows={2}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground"
                />
                <Input
                  value={currentScene.visualPrompt}
                  onChange={(e) =>
                    setScenes((prev) =>
                      prev.map((s) => (s.number === currentScene.number ? { ...s, visualPrompt: e.target.value } : s)),
                    )
                  }
                  className="h-8 text-xs"
                />
              </CardContent>
            </Card>
          ) : null}
        </section>

        {/* RIGHT — Scenes List */}
        <aside className="space-y-3 lg:col-span-3">
          <Card className="bg-surface">
            <CardContent className="space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Scenes ({scenes.length})
                </h2>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {durationSeconds}s
                </span>
              </div>

              {scenes.length === 0 ? (
                <p className="py-8 text-center text-xs text-muted-foreground">
                  Enter an idea and click <strong>Plan storyboard draft</strong> to populate editable scenes.
                </p>
              ) : (
                <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
                  {scenes.map((scene) => {
                    const active = scene.number === activeScene;
                    return (
                      <button
                        key={scene.number}
                        type="button"
                        onClick={() => setActiveScene(scene.number)}
                        className={`w-full rounded-xl border p-2.5 text-left text-xs transition ${
                          active
                            ? "border-primary bg-primary/10"
                            : "border-border bg-surface-raised/60 hover:border-border/80"
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold text-foreground">
                          <span>Scene {scene.number}</span>
                          <span className="font-mono text-[10px] text-muted-foreground">{scene.durationSec}s</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                          {scene.script}
                        </p>
                        <p className="mt-1 text-[10px] text-primary/80">{scene.voiceLabel}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
