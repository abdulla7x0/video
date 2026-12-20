"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  GripVertical,
  KeyRound,
  Loader2,
  Redo2,
  RefreshCw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Wand2,
} from "lucide-react";
import { ConnectAiModal } from "@/components/byok/connect-ai-modal";
import { loadBrowserByokConfig, type StoredByokConfig } from "@/lib/byok/browser-vault";
import { runByokStream } from "@/lib/byok/client-runner";
import { estimateTokenCount, getByokProvider } from "@/lib/byok/providers";
import {
  buildScriptSystemPrompt,
  buildScriptUserPrompt,
  parseScriptJsonOutput,
  scriptDocToAgentPrompt,
  scriptDocToMarkdown,
  scriptDocToPlainText,
} from "@/lib/byok/script-formatter";
import { ALL_SKILLS, getSkillBySlug } from "@/lib/skills/catalog";
import type { GeneratedScriptDocument, ScriptScene } from "@/lib/skills/types";
import { useToast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const DRAFT_KEY = "skillreel.studio.draft.v1";

const LENGTH_OPTIONS: Array<{ value: GeneratedScriptDocument["targetLength"]; label: string }> = [
  { value: "30s", label: "30s" },
  { value: "60s", label: "60s" },
  { value: "3min", label: "3m" },
  { value: "8min", label: "8m" },
];

const EXAMPLE_IDEAS = [
  "Why procrastinators actually care too much about doing a good job",
  "How a single software bug caused a $440 million loss in 45 minutes",
  "3 tiny pricing psychology tricks restaurants use on every menu",
];

interface ScriptSnapshot {
  title: string;
  hook: string;
  cta: string;
  scenes: ScriptScene[];
}

export function ScriptStudioWorkspace({
  initialSkillSlug,
  initialScriptId,
}: {
  initialSkillSlug?: string;
  initialScriptId?: string;
}) {
  const { showToast } = useToast();
  const [byok, setByok] = useState<StoredByokConfig | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);

  const [skillSlug, setSkillSlug] = useState<string>(
    initialSkillSlug && getSkillBySlug(initialSkillSlug) ? initialSkillSlug : "3d-stickman",
  );
  const [topic, setTopic] = useState("");
  const [targetLength, setTargetLength] = useState<GeneratedScriptDocument["targetLength"]>("60s");
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [tone, setTone] = useState("Curious & Engaging");
  const [language, setLanguage] = useState("English");
  const [audience, setAudience] = useState("YouTube & Shorts viewers");
  const [referenceNotes, setReferenceNotes] = useState("");

  const [streaming, setStreaming] = useState(false);
  const [rawStream, setRawStream] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busySceneId, setBusySceneId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedLabel, setSavedLabel] = useState<string | null>(null);
  const [copiedAgent, setCopiedAgent] = useState(false);

  const [doc, setDoc] = useState<ScriptSnapshot>({ title: "", hook: "", cta: "", scenes: [] });
  const [past, setPast] = useState<ScriptSnapshot[]>([]);
  const [future, setFuture] = useState<ScriptSnapshot[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const skill = getSkillBySlug(skillSlug) ?? ALL_SKILLS[0]!;

  const commitDoc = (next: ScriptSnapshot) => {
    setPast((p) => [...p.slice(-19), doc]);
    setFuture([]);
    setDoc(next);
  };

  const undo = () => {
    if (past.length === 0) return;
    const prev = past[past.length - 1]!;
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [doc, ...f]);
    setDoc(prev);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0]!;
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, doc]);
    setDoc(next);
  };

  useEffect(() => {
    void loadBrowserByokConfig().then(setByok);
    const refresh = () => void loadBrowserByokConfig().then(setByok);
    window.addEventListener("skillreel:byok-changed", refresh);
    return () => window.removeEventListener("skillreel:byok-changed", refresh);
  }, []);

  useEffect(() => {
    if (initialScriptId) return;
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { topic?: string; doc?: ScriptSnapshot };
        if (draft.topic) setTopic(draft.topic);
        if (draft.doc?.scenes?.length) setDoc(draft.doc);
      }
    } catch {
      // ignore
    }
  }, [initialScriptId]);

  useEffect(() => {
    if (!topic && doc.scenes.length === 0) return;
    const t = setTimeout(() => {
      try {
        window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ topic, doc }));
        setSavedLabel("Saved");
      } catch {
        // ignore
      }
    }, 600);
    return () => clearTimeout(t);
  }, [topic, doc]);

  useEffect(() => {
    if (!initialScriptId) return;
    fetch(`/api/v1/scripts/${initialScriptId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const s = data?.script;
        if (!s) return;
        setSkillSlug(s.skill_slug);
        setTopic(s.topic);
        setTargetLength(s.target_length);
        setTone(s.tone);
        setLanguage(s.language);
        setAudience(s.audience ?? "");
        setReferenceNotes(s.reference_notes ?? "");
        setDoc({
          title: s.title,
          hook: s.hook ?? "",
          cta: s.cta ?? "",
          scenes: Array.isArray(s.scenes) ? s.scenes : [],
        });
      })
      .catch(() => {});
  }, [initialScriptId]);

  const systemPrompt = useMemo(() => buildScriptSystemPrompt(skill), [skill]);
  const userPrompt = useMemo(
    () => buildScriptUserPrompt({ topic: topic || "(pending)", targetLength, tone, language, audience, referenceNotes }),
    [topic, targetLength, tone, language, audience, referenceNotes],
  );
  const estimatedIn = useMemo(
    () => estimateTokenCount(systemPrompt) + estimateTokenCount(userPrompt),
    [systemPrompt, userPrompt],
  );
  const estimatedOut =
    targetLength === "30s" ? 450 : targetLength === "60s" ? 800 : targetLength === "3min" ? 1600 : 3200;

  const handleGenerate = async (transformInstruction?: string) => {
    if (!byok) {
      setConnectOpen(true);
      return;
    }
    if (!topic.trim() && !transformInstruction) {
      setErrorMsg("Enter a video idea first (or click Try an example).");
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStreaming(true);
    setErrorMsg(null);
    setRawStream("");

    const promptToSend = transformInstruction
      ? `Apply this edit instruction: "${transformInstruction}". Return the FULL updated JSON script.\n\n${JSON.stringify(doc)}`
      : userPrompt;

    try {
      const result = await runByokStream({
        provider: byok.provider,
        model: byok.model,
        apiKey: byok.apiKey,
        customBaseUrl: byok.customBaseUrl,
        systemPrompt,
        userPrompt: promptToSend,
        maxTokens: Math.min(6000, estimatedOut + 800),
        signal: controller.signal,
        onToken: (_c, acc) => setRawStream(acc),
      });

      const parsed = parseScriptJsonOutput(result.text);
      if (!parsed) {
        setErrorMsg("The model replied, but not as valid JSON. Click Generate to retry.");
      } else {
        commitDoc(parsed);
        setRawStream("");
        showToast("Script ready! Edit or copy for your AI agent.");
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        showToast("Generation stopped", "info");
      } else {
        setErrorMsg(err instanceof Error ? err.message : "Could not generate script.");
      }
    } finally {
      setStreaming(false);
    }
  };

  const handleSceneAction = async (scene: ScriptScene, action: string) => {
    if (!byok) {
      setConnectOpen(true);
      return;
    }
    setBusySceneId(scene.id);
    try {
      const res = await runByokStream({
        provider: byok.provider,
        model: byok.model,
        apiKey: byok.apiKey,
        customBaseUrl: byok.customBaseUrl,
        systemPrompt: `Update ONE scene for "${skill.name}". Rules:\n${skill.scriptRules}\nReturn ONLY JSON: durationSec, narration, onScreenText, visualDescription, cameraNotes, sfxMusic.`,
        userPrompt: `Instruction: ${action}\nScene:\n${JSON.stringify(scene)}`,
        maxTokens: 600,
      });
      const match = res.text.match(/\{[\s\S]*\}/);
      if (match) {
        const next = JSON.parse(match[0]) as Partial<ScriptScene>;
        commitDoc({
          ...doc,
          scenes: doc.scenes.map((s) => (s.id === scene.id ? { ...s, ...next, id: s.id, sceneNumber: s.sceneNumber } : s)),
        });
        showToast(`Scene ${scene.sceneNumber} updated`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Scene update failed.");
    } finally {
      setBusySceneId(null);
    }
  };

  const reorderScenes = (from: number, to: number) => {
    if (from === to || to < 0 || to >= doc.scenes.length) return;
    const copy = [...doc.scenes];
    const [item] = copy.splice(from, 1);
    if (!item) return;
    copy.splice(to, 0, item);
    commitDoc({ ...doc, scenes: copy.map((s, i) => ({ ...s, sceneNumber: i + 1 })) });
  };

  const buildMd = () =>
    scriptDocToMarkdown({
      title: doc.title || topic || "Untitled Script",
      skillName: skill.name,
      targetLength,
      tone,
      language,
      hook: doc.hook,
      scenes: doc.scenes,
      cta: doc.cta,
    });

  const copyForAgent = async () => {
    const prompt = scriptDocToAgentPrompt({
      title: doc.title || topic,
      skillName: skill.name,
      skillSlug: skill.slug,
      targetLength,
      tone,
      language,
      hook: doc.hook,
      scenes: doc.scenes,
      cta: doc.cta,
    });
    await navigator.clipboard.writeText(prompt);
    setCopiedAgent(true);
    showToast("Copied agent-ready prompt!");
    setTimeout(() => setCopiedAgent(false), 1800);
  };

  const copyPlain = async () => {
    await navigator.clipboard.writeText(scriptDocToPlainText({ title: doc.title, hook: doc.hook, scenes: doc.scenes, cta: doc.cta }));
    showToast("Copied plain text!");
  };

  const downloadMd = () => {
    const blob = new Blob([buildMd()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(doc.title || skill.slug).toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded .md script");
  };

  const saveAccount = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/scripts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillSlug: skill.slug,
          title: doc.title || topic.slice(0, 80) || "Untitled Script",
          topic: topic || doc.title,
          targetLength,
          tone,
          language,
          audience,
          referenceNotes,
          hook: doc.hook,
          cta: doc.cta,
          scenes: doc.scenes,
          contentMarkdown: buildMd(),
          providerUsed: byok?.provider,
          modelUsed: byok?.model,
          estimatedTokens: estimatedIn + estimatedOut,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) setErrorMsg(data?.error?.message ?? "Sign in to save to your account.");
      else showToast("Saved to My Scripts");
    } finally {
      setSaving(false);
    }
  };

  const totalDuration = doc.scenes.reduce((a, s) => a + s.durationSec, 0);

  return (
    <div className="mx-auto max-w-content px-4 py-8 sm:px-6">
      <ConnectAiModal
        open={connectOpen}
        onClose={() => setConnectOpen(false)}
        onConnected={(cfg) => setByok(cfg)}
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
            Script Studio
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a style, enter an idea, get a scene-by-scene script formatted for your AI agent.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedLabel ? <span className="text-xs text-muted-foreground">{savedLabel}</span> : null}
          <button
            type="button"
            onClick={() => setConnectOpen(true)}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition ${
              byok
                ? "border-success/35 bg-success/10 text-success"
                : "border-warning/40 bg-warning/10 text-warning"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${byok ? "bg-success" : "bg-warning"}`} />
            {byok ? `${getByokProvider(byok.provider).shortName} · ${byok.model}` : "Connect AI"}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT — Guided Form */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="bg-surface">
            <CardContent className="space-y-5 p-5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-foreground">1. Your idea</label>
                  <button
                    type="button"
                    onClick={() => {
                      const next = EXAMPLE_IDEAS[Math.floor(Math.random() * EXAMPLE_IDEAS.length)]!;
                      setTopic(next);
                    }}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Try an example
                  </button>
                </div>
                <textarea
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  rows={3}
                  placeholder="Describe your video in one or two plain sentences..."
                  className="w-full rounded-[10px] border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">2. Video style</label>
                <div className="grid max-h-56 grid-cols-2 gap-2 overflow-y-auto pr-1">
                  {ALL_SKILLS.map((s) => {
                    const active = s.slug === skillSlug;
                    return (
                      <button
                        key={s.slug}
                        type="button"
                        onClick={() => setSkillSlug(s.slug)}
                        className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition ${
                          active
                            ? "border-primary bg-primary/10"
                            : "border-border bg-surface-raised/60 hover:border-border/80"
                        }`}
                      >
                        <span
                          className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: s.accentColor }}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-foreground">{s.name}</div>
                          <div className="text-[10px] text-muted-foreground">{s.isPremium ? "Pro" : "Free"}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-foreground">3. Length</label>
                <div className="grid grid-cols-4 gap-1.5 rounded-[10px] border border-border bg-background p-1">
                  {LENGTH_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTargetLength(opt.value)}
                      className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                        targetLength === opt.value
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowMoreOptions((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  {showMoreOptions ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  More options (tone, language, audience)
                </button>
                {showMoreOptions ? (
                  <div className="mt-3 space-y-3 border-t border-border pt-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <Input value={tone} onChange={(e) => setTone(e.target.value)} placeholder="Tone" className="h-9 text-xs" />
                      <Input value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Language" className="h-9 text-xs" />
                    </div>
                    <Input value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Audience" className="h-9 text-xs" />
                    <textarea
                      value={referenceNotes}
                      onChange={(e) => setReferenceNotes(e.target.value)}
                      rows={2}
                      placeholder="Optional facts, links, or notes..."
                      className="w-full rounded-[10px] border border-border bg-background px-3 py-2 text-xs text-foreground"
                    />
                  </div>
                ) : null}
              </div>

              <div className="flex items-center justify-between rounded-[10px] border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                <span>Est. token spend (your key)</span>
                <span className="font-mono text-foreground">~{estimatedIn + estimatedOut} tok</span>
              </div>

              {errorMsg ? (
                <div className="rounded-xl border border-danger/35 bg-danger/10 p-3 text-xs text-danger">
                  <p>{errorMsg}</p>
                </div>
              ) : null}

              {streaming ? (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-danger/40 text-danger"
                  onClick={() => abortRef.current?.abort()}
                >
                  <Square className="mr-2 h-3.5 w-3.5 fill-current" />
                  Stop generating
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="accent"
                  size="lg"
                  className="w-full active:scale-[0.98]"
                  onClick={() => void handleGenerate()}
                >
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate script
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT — Live Scene Cards Output */}
        <div className="space-y-4 lg:col-span-7" aria-live="polite">
          {!byok && doc.scenes.length === 0 && !streaming ? (
            <Card className="border-dashed border-primary/40 bg-primary/5">
              <CardContent className="space-y-4 p-8 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                  <KeyRound className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">Connect your AI in 3 quick steps</h2>
                  <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                    Google Gemini has a free tier with no credit card required. Your key stays strictly in your browser.
                  </p>
                </div>
                <Button variant="accent" onClick={() => setConnectOpen(true)}>
                  Connect AI key
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {streaming || (rawStream && doc.scenes.length === 0) ? (
            <Card>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center gap-2 text-xs font-medium text-primary">
                  {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>Writing scenes live...</span>
                </div>
                <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-[10px] border border-border bg-background p-4 font-mono text-xs text-foreground">
                  {rawStream || "Waiting for first token..."}
                </pre>
              </CardContent>
            </Card>
          ) : null}

          {doc.scenes.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-3">
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="accent" onClick={() => void copyForAgent()}>
                    {copiedAgent ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
                    Copy for my AI agent
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void copyPlain()}>Copy text</Button>
                  <Button size="sm" variant="outline" onClick={downloadMd}>
                    <Download className="mr-1.5 h-3.5 w-3.5" /> .md
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void saveAccount()} disabled={saving}>
                    <Save className="mr-1.5 h-3.5 w-3.5" /> Save
                  </Button>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={undo} disabled={past.length === 0} aria-label="Undo" className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-raised disabled:opacity-30">
                    <Undo2 className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={redo} disabled={future.length === 0} aria-label="Redo" className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-raised disabled:opacity-30">
                    <Redo2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 rounded-2xl border border-border bg-surface p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">Timeline · {doc.scenes.length} scenes</span>
                  <span className="font-mono text-muted-foreground">{totalDuration}s total</span>
                </div>
                <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full bg-background p-0.5">
                  {doc.scenes.map((s, i) => (
                    <div
                      key={s.id}
                      title={`Scene ${i + 1}: ${s.durationSec}s`}
                      style={{ flexGrow: s.durationSec }}
                      className={`h-full rounded-full transition-all ${
                        i === 0 ? "bg-primary" : i === doc.scenes.length - 1 ? "bg-success/80" : "bg-primary/50"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <Card>
                <CardContent className="space-y-3 p-4">
                  <Input
                    value={doc.title}
                    onChange={(e) => commitDoc({ ...doc, title: e.target.value })}
                    className="font-semibold"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Badge>Hook · 0–3s</Badge>
                      <button
                        type="button"
                        onClick={() => void handleGenerate("Make the hook much stronger and punchier.")}
                        className="text-[11px] font-medium text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <Wand2 className="h-3 w-3" /> Make stronger
                      </button>
                    </div>
                    <textarea
                      value={doc.hook}
                      onChange={(e) => commitDoc({ ...doc, hook: e.target.value })}
                      rows={2}
                      className="w-full rounded-[10px] border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-foreground"
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-3">
                {doc.scenes.map((scene, idx) => (
                  <motion.div
                    key={scene.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: Math.min(idx * 0.03, 0.25) }}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null) reorderScenes(dragIndex, idx);
                      setDragIndex(null);
                    }}
                    className={`rounded-2xl border bg-surface p-4 space-y-2.5 transition ${
                      dragIndex === idx ? "border-primary opacity-70" : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <GripVertical className="h-4 w-4 cursor-grab text-muted-foreground" />
                        <span className="rounded-md bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                          Scene {idx + 1}
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={scene.durationSec}
                          onChange={(e) =>
                            commitDoc({
                              ...doc,
                              scenes: doc.scenes.map((s) =>
                                s.id === scene.id ? { ...s, durationSec: Math.max(1, Number(e.target.value) || 5) } : s,
                              ),
                            })
                          }
                          className="w-12 rounded border border-border bg-background px-1.5 py-0.5 text-center font-mono text-xs text-foreground"
                        />
                        <span className="text-xs text-muted-foreground">s</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1 text-[11px]">
                        {["Regenerate", "Shorten", "Funnier", "Stronger"].map((act) => (
                          <button
                            key={act}
                            type="button"
                            disabled={busySceneId === scene.id}
                            onClick={() => void handleSceneAction(scene, act)}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-raised px-2 py-1 font-medium text-muted-foreground hover:text-foreground"
                          >
                            {busySceneId === scene.id && act === "Regenerate" ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : act === "Regenerate" ? (
                              <RefreshCw className="h-3 w-3" />
                            ) : null}
                            {act}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            commitDoc({
                              ...doc,
                              scenes: doc.scenes.filter((s) => s.id !== scene.id).map((s, i) => ({ ...s, sceneNumber: i + 1 })),
                            })
                          }
                          aria-label="Delete scene"
                          className="rounded-md p-1 text-muted-foreground hover:bg-danger/10 hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <textarea
                      value={scene.narration}
                      onChange={(e) =>
                        commitDoc({
                          ...doc,
                          scenes: doc.scenes.map((s) => (s.id === scene.id ? { ...s, narration: e.target.value } : s)),
                        })
                      }
                      rows={2}
                      className="w-full rounded-[10px] border border-border bg-background px-3 py-2 text-sm text-foreground"
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input value={scene.onScreenText} onChange={(e) => commitDoc({ ...doc, scenes: doc.scenes.map((s) => (s.id === scene.id ? { ...s, onScreenText: e.target.value } : s)) })} placeholder="On-screen text" className="h-8 text-xs" />
                      <Input value={scene.sfxMusic} onChange={(e) => commitDoc({ ...doc, scenes: doc.scenes.map((s) => (s.id === scene.id ? { ...s, sfxMusic: e.target.value } : s)) })} placeholder="Sound / music" className="h-8 text-xs" />
                    </div>
                  </motion.div>
                ))}
              </div>

              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex-1 min-w-[200px]">
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Closing CTA</div>
                    <Input value={doc.cta} onChange={(e) => commitDoc({ ...doc, cta: e.target.value })} className="h-9 text-xs" />
                  </div>
                  <Link href={`/skills/${skill.slug}`} className="text-xs font-medium text-primary hover:underline">
                    Download {skill.name} ZIP →
                  </Link>
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
