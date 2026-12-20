"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
  Zap,
} from "lucide-react";
import {
  API_KEY_PROVIDERS,
  FREE_INFRA_EXTRAS,
  type ApiKeyProviderId,
  type ProviderCatalogEntry,
} from "@/lib/ai/api-key-catalog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ApiKeyStatusItem {
  provider: ApiKeyProviderId;
  hasUserKey: boolean;
  hasServerEnvKey: boolean;
  keyPreview: string | null;
  defaultModel: string | null;
  lastTestStatus: "connected" | "error" | null;
  lastTestMessage: string | null;
  lastTestedAt: string | null;
  updatedAt: string | null;
}

interface ApiKeysResponse {
  mode: "local_preview" | "signed_out" | "migration_pending" | "database";
  supabaseConfigured: boolean;
  encryptionConfigured: boolean;
  authenticated: boolean;
  warning?: string;
  keys: ApiKeyStatusItem[];
}

interface TestFeedback {
  ok: boolean;
  message: string;
}

export function ApiKeysManager() {
  const [statusData, setStatusData] = useState<ApiKeysResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [inputs, setInputs] = useState<Record<ApiKeyProviderId, string>>({
    gemini: "",
    elevenlabs: "",
    fal: "",
  });
  const [models, setModels] = useState<Record<ApiKeyProviderId, string>>({
    gemini: "gemini-2.5-flash",
    elevenlabs: "",
    fal: "",
  });
  const [showKey, setShowKey] = useState<Record<ApiKeyProviderId, boolean>>({
    gemini: false,
    elevenlabs: false,
    fal: false,
  });
  const [expandedGuides, setExpandedGuides] = useState<Record<ApiKeyProviderId, boolean>>({
    gemini: true,
    elevenlabs: false,
    fal: false,
  });
  const [busy, setBusy] = useState<Record<ApiKeyProviderId, "test" | "save" | "delete" | null>>({
    gemini: null,
    elevenlabs: null,
    fal: null,
  });
  const [feedback, setFeedback] = useState<Record<ApiKeyProviderId, TestFeedback | null>>({
    gemini: null,
    elevenlabs: null,
    fal: null,
  });
  const [copiedEnv, setCopiedEnv] = useState(false);

  const loadStatuses = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/api-keys", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as ApiKeysResponse;
      setStatusData(data);
      const geminiRow = data.keys.find((k) => k.provider === "gemini");
      if (geminiRow?.defaultModel) {
        setModels((prev) => ({ ...prev, gemini: geminiRow.defaultModel ?? prev.gemini }));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatuses();
  }, [loadStatuses]);

  const statusByProvider = useMemo(() => {
    const map = new Map<ApiKeyProviderId, ApiKeyStatusItem>();
    for (const item of statusData?.keys ?? []) {
      map.set(item.provider, item);
    }
    return map;
  }, [statusData]);

  const canSaveToDb =
    Boolean(statusData?.mode === "database") &&
    Boolean(statusData?.authenticated) &&
    Boolean(statusData?.encryptionConfigured);

  const connectedCount = useMemo(() => {
    let count = 0;
    for (const p of API_KEY_PROVIDERS) {
      const item = statusByProvider.get(p.id);
      if (item?.hasUserKey || item?.hasServerEnvKey || feedback[p.id]?.ok) {
        count += 1;
      }
    }
    return count;
  }, [statusByProvider, feedback]);

  async function handleTest(provider: ApiKeyProviderId) {
    setBusy((prev) => ({ ...prev, [provider]: "test" }));
    setFeedback((prev) => ({ ...prev, [provider]: null }));
    try {
      const rawKey = inputs[provider].trim();
      const res = await fetch("/api/v1/api-keys/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          ...(rawKey ? { apiKey: rawKey } : {}),
          ...(provider === "gemini" && models.gemini ? { defaultModel: models.gemini } : {}),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: { message?: string } };
      setFeedback((prev) => ({
        ...prev,
        [provider]: {
          ok: Boolean(data.ok),
          message: data.message ?? data.error?.message ?? "Connection test failed.",
        },
      }));
      if (!rawKey) {
        await loadStatuses();
      }
    } catch {
      setFeedback((prev) => ({
        ...prev,
        [provider]: { ok: false, message: "Could not reach /api/v1/api-keys/test." },
      }));
    } finally {
      setBusy((prev) => ({ ...prev, [provider]: null }));
    }
  }

  async function handleSave(provider: ApiKeyProviderId) {
    const rawKey = inputs[provider].trim();
    if (!rawKey) {
      setFeedback((prev) => ({
        ...prev,
        [provider]: { ok: false, message: "Paste your API key in the field before saving." },
      }));
      return;
    }

    setBusy((prev) => ({ ...prev, [provider]: "save" }));
    setFeedback((prev) => ({ ...prev, [provider]: null }));
    try {
      const res = await fetch("/api/v1/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          apiKey: rawKey,
          ...(provider === "gemini" && models.gemini ? { defaultModel: models.gemini } : {}),
        }),
      });
      const data = (await res.json()) as { saved?: boolean; error?: { message?: string } };
      if (!res.ok) {
        setFeedback((prev) => ({
          ...prev,
          [provider]: {
            ok: false,
            message: data.error?.message ?? "Failed to save API key.",
          },
        }));
        return;
      }

      setInputs((prev) => ({ ...prev, [provider]: "" }));
      setShowKey((prev) => ({ ...prev, [provider]: false }));
      setFeedback((prev) => ({
        ...prev,
        [provider]: {
          ok: true,
          message: "Saved securely with AES-256-GCM encryption. Click Test Connection to verify.",
        },
      }));
      await loadStatuses();
    } catch {
      setFeedback((prev) => ({
        ...prev,
        [provider]: { ok: false, message: "Could not reach /api/v1/api-keys." },
      }));
    } finally {
      setBusy((prev) => ({ ...prev, [provider]: null }));
    }
  }

  async function handleDelete(provider: ApiKeyProviderId) {
    setBusy((prev) => ({ ...prev, [provider]: "delete" }));
    setFeedback((prev) => ({ ...prev, [provider]: null }));
    try {
      const res = await fetch("/api/v1/api-keys", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const data = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setFeedback((prev) => ({
          ...prev,
          [provider]: { ok: false, message: data.error?.message ?? "Could not remove key." },
        }));
        return;
      }
      setFeedback((prev) => ({
        ...prev,
        [provider]: { ok: true, message: "Saved API key removed from your account." },
      }));
      await loadStatuses();
    } finally {
      setBusy((prev) => ({ ...prev, [provider]: null }));
    }
  }

  const envSnippet = useMemo(() => {
    const lines = [
      `GEMINI_API_KEY=${inputs.gemini.trim() || "your-google-ai-studio-key"}`,
      `GEMINI_TEXT_MODEL=${models.gemini || "gemini-2.5-flash"}`,
      `ELEVENLABS_API_KEY=${inputs.elevenlabs.trim() || "your-elevenlabs-key"}`,
      `FAL_KEY=${inputs.fal.trim() || "your-fal-key"}`,
    ];
    return lines.join("\n");
  }, [inputs, models.gemini]);

  async function handleCopyEnv() {
    try {
      await navigator.clipboard.writeText(envSnippet);
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 2000);
    } catch {
      setCopiedEnv(false);
    }
  }

  function renderStatusBadge(provider: ProviderCatalogEntry) {
    const saved = statusByProvider.get(provider.id);
    const live = feedback[provider.id];

    if (live?.ok) {
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          Connected
        </Badge>
      );
    }
    if (saved?.hasUserKey) {
      if (saved.lastTestStatus === "error") {
        return (
          <Badge variant="danger">
            <XCircle className="h-3 w-3" />
            Needs check
          </Badge>
        );
      }
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" />
          Saved ({saved.keyPreview})
        </Badge>
      );
    }
    if (saved?.hasServerEnvKey) {
      return (
        <Badge variant="secondary">
          <Zap className="h-3 w-3" />
          Server .env active
        </Badge>
      );
    }
    return <Badge variant="muted">Not connected</Badge>;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="default">
              <KeyRound className="h-3 w-3" />
              Bring Your Own Keys
            </Badge>
            <Badge variant={connectedCount > 0 ? "success" : "muted"}>
              {connectedCount} / {API_KEY_PROVIDERS.length} ready
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            API Keys &amp; Easy Connect
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Connect your own AI provider keys to power scripts, voiceovers, and video scenes.
            Start with the <span className="font-medium text-emerald-300">most free option</span>{" "}
            first — no credit card required to test Gemini &amp; ElevenLabs.
          </p>
        </div>
      </div>

      {/* Mode / Setup Notice */}
      {!loading && statusData?.mode === "local_preview" ? (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-semibold text-amber-100">Local setup mode: </span>
            Supabase is not connected yet, so you can{" "}
            <strong className="text-amber-100">Test Connection</strong> live right now and copy
            your ready-made <code className="rounded bg-black/30 px-1">.env.local</code> snippet
            below. Once Supabase + <code className="rounded bg-black/30 px-1">APP_ENCRYPTION_KEY</code>{" "}
            are set, keys can be saved encrypted to your account.
          </div>
          <Badge variant="warning" className="w-fit shrink-0">
            Test Live Available
          </Badge>
        </div>
      ) : null}

      {!loading && statusData?.mode === "signed_out" ? (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <span className="font-semibold text-amber-100">Sign in to save keys: </span>
          You can still test any key right now, or log in to store encrypted keys inside your
          account.
        </div>
      ) : null}

      {!loading && statusData?.mode === "migration_pending" && statusData.warning ? (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <span className="font-semibold text-amber-100">Database migration needed: </span>
          {statusData.warning}
        </div>
      ) : null}

      {!loading && statusData?.mode === "database" && !statusData.encryptionConfigured ? (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <span className="font-semibold text-amber-100">Encryption key missing: </span>
          Set <code className="rounded bg-black/30 px-1">APP_ENCRYPTION_KEY</code> in your server
          environment to enable saving encrypted keys to the database.
        </div>
      ) : null}

      {/* Recommended Free Comparison Strip */}
      <Card className="border-emerald-500/25 bg-gradient-to-br from-emerald-500/10 via-surface to-surface">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-300" />
            <CardTitle className="text-base">Most Free Starter Combo (Recommended)</CardTitle>
          </div>
          <CardDescription>
            Providers ranked from most free to lowest-cost pay-as-you-go so you can test the studio
            for $0 before spending anything.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            {API_KEY_PROVIDERS.map((p) => (
              <div
                key={p.id}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-xl border p-4",
                  p.freeTierRank === 1
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-border bg-background/50",
                )}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      #{p.freeTierRank}
                    </span>
                    <Badge
                      variant={
                        p.freeTierRank === 1
                          ? "success"
                          : p.freeTierRank === 2
                            ? "secondary"
                            : "warning"
                      }
                    >
                      {p.freeTierBadge}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-foreground">{p.name}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {p.freeTierSummary}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-muted-foreground">
                    {p.creditCardRequired ? "Prepaid balance" : "No card needed"}
                  </span>
                  <a
                    href={p.keysUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:underline"
                  >
                    Get key
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Provider Key Cards */}
      <div className="space-y-5">
        {API_KEY_PROVIDERS.map((provider) => {
          const saved = statusByProvider.get(provider.id);
          const itemBusy = busy[provider.id];
          const itemFeedback = feedback[provider.id];
          const guideOpen = expandedGuides[provider.id];
          const isVisible = showKey[provider.id];
          const inputVal = inputs[provider.id];

          return (
            <Card
              key={provider.id}
              className={cn(
                "overflow-hidden transition-colors",
                provider.freeTierRank === 1 && "border-emerald-500/30",
              )}
            >
              <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-lg">{provider.name}</CardTitle>
                    <Badge
                      variant={
                        provider.freeTierRank === 1
                          ? "success"
                          : provider.freeTierRank === 2
                            ? "secondary"
                            : "warning"
                      }
                    >
                      {provider.freeTierBadge}
                    </Badge>
                    {renderStatusBadge(provider)}
                  </div>
                  <CardDescription>
                    {provider.role} · Env var:{" "}
                    <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-foreground">
                      {provider.envVar}
                    </code>
                  </CardDescription>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={provider.keysUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({
                      variant: provider.freeTierRank === 1 ? "accent" : "secondary",
                      size: "sm",
                    })}
                  >
                    Get free key
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={provider.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Pricing docs
                  </a>
                </div>
              </CardHeader>

              <CardContent className="space-y-5">
                {/* Input Row */}
                <div className="grid gap-4 lg:grid-cols-12">
                  <div
                    className={cn(
                      "space-y-1.5",
                      provider.modelOptions ? "lg:col-span-7" : "lg:col-span-12",
                    )}
                  >
                    <Label htmlFor={`key-${provider.id}`}>
                      {saved?.hasUserKey
                        ? `Replace saved key (current: ${saved.keyPreview})`
                        : `Paste your ${provider.name} API key`}
                    </Label>
                    <div className="relative flex items-center">
                      <Input
                        id={`key-${provider.id}`}
                        type={isVisible ? "text" : "password"}
                        value={inputVal}
                        onChange={(e) =>
                          setInputs((prev) => ({ ...prev, [provider.id]: e.target.value }))
                        }
                        placeholder={provider.placeholder}
                        autoComplete="off"
                        spellCheck={false}
                        className="pr-10 font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowKey((prev) => ({ ...prev, [provider.id]: !prev[provider.id] }))
                        }
                        aria-label={isVisible ? "Hide API key" : "Show API key"}
                        className="absolute right-2.5 text-muted-foreground hover:text-foreground"
                      >
                        {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {provider.modelOptions ? (
                    <div className="space-y-1.5 lg:col-span-5">
                      <Label htmlFor={`model-${provider.id}`}>Default model</Label>
                      <select
                        id={`model-${provider.id}`}
                        value={models[provider.id]}
                        onChange={(e) =>
                          setModels((prev) => ({ ...prev, [provider.id]: e.target.value }))
                        }
                        className="flex h-10 w-full rounded-lg border border-border bg-background/80 px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {provider.modelOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label} — {opt.note}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleTest(provider.id)}
                    disabled={itemBusy !== null}
                  >
                    {itemBusy === "test" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Zap className="h-3.5 w-3.5" />
                    )}
                    {itemBusy === "test" ? "Testing..." : "Test connection"}
                  </Button>

                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => handleSave(provider.id)}
                    disabled={!canSaveToDb || itemBusy !== null || !inputVal.trim()}
                    title={
                      canSaveToDb
                        ? "Save encrypted key to your account"
                        : "Requires Supabase sign-in + APP_ENCRYPTION_KEY (or use the .env.local snippet below)"
                    }
                  >
                    {itemBusy === "save" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    )}
                    {itemBusy === "save" ? "Saving..." : "Save encrypted key"}
                  </Button>

                  {saved?.hasUserKey ? (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(provider.id)}
                      disabled={itemBusy !== null}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedGuides((prev) => ({
                        ...prev,
                        [provider.id]: !prev[provider.id],
                      }))
                    }
                    className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
                  >
                    How to connect
                    {guideOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {/* Live feedback */}
                {itemFeedback ? (
                  <div
                    className={cn(
                      "flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs",
                      itemFeedback.ok
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                        : "border-red-500/30 bg-red-500/10 text-red-200",
                    )}
                  >
                    {itemFeedback.ok ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-300" />
                    )}
                    <span>{itemFeedback.message}</span>
                  </div>
                ) : saved?.lastTestMessage ? (
                  <div
                    className={cn(
                      "flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs",
                      saved.lastTestStatus === "connected"
                        ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-200/90"
                        : "border-red-500/20 bg-red-500/5 text-red-200/90",
                    )}
                  >
                    <span>
                      Last test: {saved.lastTestMessage}
                      {saved.lastTestedAt
                        ? ` (${new Date(saved.lastTestedAt).toLocaleString()})`
                        : ""}
                    </span>
                  </div>
                ) : null}

                {/* Step-by-step connection guide */}
                {guideOpen ? (
                  <div className="space-y-3 rounded-xl border border-border bg-background/50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      How to get your key &amp; connect ({provider.name})
                    </p>
                    <ol className="space-y-2 text-xs text-foreground/90">
                      {provider.steps.map((step, idx) => (
                        <li key={step} className="flex items-start gap-2.5">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                            {idx + 1}
                          </span>
                          <span className="leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="space-y-1 border-t border-border/70 pt-3">
                      {provider.tips.map((tip) => (
                        <p key={tip} className="text-[11px] text-muted-foreground">
                          • {tip}
                        </p>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick .env.local generator for local dev */}
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
          <div className="space-y-1">
            <CardTitle className="text-base">Quick Local Setup (.env.local)</CardTitle>
            <CardDescription>
              Running locally without Supabase? Paste your keys above, copy this block into{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px] text-foreground">
                .env.local
              </code>
              , and restart <code className="rounded bg-muted px-1 py-0.5 text-[11px] text-foreground">npm run dev</code>.
            </CardDescription>
          </div>
          <Button variant="secondary" size="sm" onClick={handleCopyEnv}>
            <Copy className="h-3.5 w-3.5" />
            {copiedEnv ? "Copied!" : "Copy snippet"}
          </Button>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded-xl border border-border bg-background/80 p-4 font-mono text-xs leading-relaxed text-emerald-200">
            {envSnippet}
          </pre>
          <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            Security note: Saved DB keys are encrypted with AES-256-GCM on the server. Raw keys are
            never sent back from the API after saving. Never commit <code>.env.local</code> to git.
          </p>
        </CardContent>
      </Card>

      {/* Free infrastructure tiers reference */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Free Cloud Services for Full Self-Hosting</CardTitle>
          <CardDescription>
            To unlock accounts, saving keys to DB, private video uploads, and background queues,
            these three services all offer generous free tiers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-3">
            {FREE_INFRA_EXTRAS.map((extra) => (
              <div
                key={extra.name}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/40 p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">{extra.name}</p>
                    <Badge variant="success">Free tier</Badge>
                  </div>
                  <p className="text-xs font-medium text-secondary">{extra.role}</p>
                  <p className="text-xs text-muted-foreground">{extra.freeLimit}</p>
                </div>
                <div className="space-y-1.5">
                  <p className="truncate font-mono text-[10px] text-muted-foreground" title={extra.envVars}>
                    {extra.envVars}
                  </p>
                  <a
                    href={extra.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
                  >
                    Open dashboard
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
