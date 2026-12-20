"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  loadBrowserByokConfig,
  saveBrowserByokConfig,
  wipeBrowserByokConfig,
  type StoredByokConfig,
} from "@/lib/byok/browser-vault";
import { testByokConnection } from "@/lib/byok/client-runner";
import {
  BYOK_PROVIDERS,
  getByokProvider,
  type ByokProviderId,
} from "@/lib/byok/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function ConnectAiPanel({
  onConnectedChange,
  compact = false,
}: {
  onConnectedChange?: (config: StoredByokConfig | null) => void;
  compact?: boolean;
}) {
  const [provider, setProvider] = useState<ByokProviderId>("gemini");
  const [model, setModel] = useState<string>("gemini-2.5-flash");
  const [customModel, setCustomModel] = useState<string>("");
  const [customBaseUrl, setCustomBaseUrl] = useState<string>("http://localhost:11434/v1");
  const [apiKeyInput, setApiKeyInput] = useState<string>("");
  const [syncEnabled, setSyncEnabled] = useState<boolean>(false);

  const [savedConfig, setSavedConfig] = useState<StoredByokConfig | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; message: string } | null>(null);

  useEffect(() => {
    void loadBrowserByokConfig().then((cfg) => {
      if (cfg) {
        setSavedConfig(cfg);
        setProvider(cfg.provider);
        setModel(cfg.model);
        setCustomBaseUrl(cfg.customBaseUrl ?? "http://localhost:11434/v1");
        setSyncEnabled(cfg.syncEnabled);
      }
    });
  }, []);

  const providerDef = getByokProvider(provider);
  const activeModel = customModel.trim() || model;

  const handleProviderChange = (next: ByokProviderId) => {
    setProvider(next);
    const def = getByokProvider(next);
    setModel(def.models[0]?.id ?? "");
    setCustomModel("");
    setCustomBaseUrl(def.defaultBaseUrl);
    setFeedback(null);
  };

  const resolveEffectiveKey = () =>
    apiKeyInput.trim() || (savedConfig?.provider === provider ? savedConfig.apiKey : "");

  const handleTest = async () => {
    const key = resolveEffectiveKey();
    if (!key && provider !== "custom") {
      setFeedback({ kind: "err", message: "Paste your API key first before testing." });
      return;
    }
    if (!activeModel) {
      setFeedback({ kind: "err", message: "Select or enter a model ID." });
      return;
    }
    setTesting(true);
    setFeedback(null);
    const res = await testByokConnection({
      provider,
      model: activeModel,
      apiKey: key,
      customBaseUrl: provider === "custom" ? customBaseUrl : undefined,
    });
    setTesting(false);
    setFeedback({ kind: res.ok ? "ok" : "err", message: res.message });
  };

  const handleSave = async () => {
    const key = resolveEffectiveKey();
    if (!key && provider !== "custom") {
      setFeedback({ kind: "err", message: "Enter your API key to save." });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await saveBrowserByokConfig({
        provider,
        model: activeModel,
        customBaseUrl: provider === "custom" ? customBaseUrl : undefined,
        apiKey: key,
        syncEnabled,
      });
      setSavedConfig(saved);
      setApiKeyInput(""); // Never keep raw key sitting in input after saving

      // Optional cross-device encrypted sync (OFF by default).
      if (syncEnabled) {
        const res = await fetch("/api/v1/ai/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider,
            model: activeModel,
            customBaseUrl: provider === "custom" ? customBaseUrl : undefined,
            syncEnabled: true,
            apiKey: key,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          setFeedback({
            kind: "ok",
            message: `Saved encrypted in this browser. Server sync skipped: ${err?.error?.message ?? "Sign in or configure APP_ENCRYPTION_KEY."}`,
          });
        } else {
          setFeedback({
            kind: "ok",
            message: "Saved encrypted in your browser AND synced encrypted (AES-256-GCM) to your account.",
          });
        }
      } else {
        setFeedback({
          kind: "ok",
          message: "Saved locally with Web Crypto AES-256-GCM. Your key never touched our server.",
        });
      }
      onConnectedChange?.(saved);
    } catch (err) {
      setFeedback({
        kind: "err",
        message: err instanceof Error ? err.message : "Failed to save key.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEverywhere = async () => {
    await wipeBrowserByokConfig();
    await fetch("/api/v1/ai/settings", { method: "DELETE" }).catch(() => {});
    setSavedConfig(null);
    setApiKeyInput("");
    setSyncEnabled(false);
    setFeedback({ kind: "ok", message: "API key wiped from this browser and account sync." });
    onConnectedChange?.(null);
  };

  return (
    <Card className={compact ? "border-border/80 bg-card" : "border-border bg-card"}>
      <CardContent className={compact ? "space-y-4 p-4" : "space-y-6 p-6"}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              <h3 className="text-base font-semibold text-foreground">Connect AI Provider (BYOK)</h3>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Bring your own API key so you pay zero markup and have no script limits from us.
            </p>
          </div>
          {savedConfig ? (
            <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30">
              Connected: {getByokProvider(savedConfig.provider).shortName} ({savedConfig.keyPreview || "local"})
            </Badge>
          ) : (
            <Badge variant="outline">Not connected</Badge>
          )}
        </div>

        {/* Provider Tabs */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {BYOK_PROVIDERS.map((p) => {
            const active = provider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleProviderChange(p.id)}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-surface/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                <div className="font-semibold">{p.shortName}</div>
                {p.freeTierNote ? (
                  <div className="mt-0.5 text-[10px] text-emerald-500">{p.freeTierNote}</div>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">API Key</label>
              <a
                href={providerDef.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
              >
                Get key <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <Input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder={
                savedConfig?.provider === provider && savedConfig.keyPreview
                  ? `Saved (${savedConfig.keyPreview}) — enter new key to replace`
                  : providerDef.keyPlaceholder
              }
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Model</label>
            <select
              value={model}
              onChange={(e) => {
                setModel(e.target.value);
                setCustomModel("");
              }}
              className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {providerDef.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} {m.note ? `— ${m.note}` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Custom model ID <span className="text-muted-foreground">(optional override)</span>
            </label>
            <Input
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              placeholder="e.g. claude-sonnet-4-20250514 or llama3.2"
            />
          </div>

          {provider === "custom" ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">OpenAI-compatible Base URL</label>
              <Input
                value={customBaseUrl}
                onChange={(e) => setCustomBaseUrl(e.target.value)}
                placeholder="http://localhost:11434/v1"
              />
            </div>
          ) : (
            <div className="flex items-end">
              <p className="text-xs text-muted-foreground">{providerDef.description}</p>
            </div>
          )}
        </div>

        {/* Privacy note + optional sync */}
        <div className="rounded-xl border border-border/80 bg-surface/60 p-3.5 text-xs">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <div className="space-y-2">
              <p className="text-foreground font-medium">Browser-only by default — we never see your key.</p>
              <p className="text-muted-foreground leading-relaxed">
                Your API key is encrypted with Web Crypto (AES-256-GCM) inside your browser and sent directly to your AI provider. If a provider blocks browser requests (CORS), we use a stateless pass-through proxy that never stores or logs keys or prompts.
              </p>
              <label className="flex items-center gap-2 pt-1 text-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={syncEnabled}
                  onChange={(e) => setSyncEnabled(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border accent-primary"
                />
                <span>Optional: Sync encrypted across my devices (AES-256-GCM, off by default)</span>
              </label>
            </div>
          </div>
        </div>

        {feedback ? (
          <div
            className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
              feedback.kind === "ok"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                : "border-red-500/30 bg-red-500/10 text-red-400"
            }`}
          >
            {feedback.kind === "ok" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleTest} disabled={testing}>
              {testing ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Test connection
            </Button>
            <Button type="button" variant="accent" size="sm" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Save key
            </Button>
          </div>
          {savedConfig ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-400 hover:bg-red-500/10 hover:text-red-300"
              onClick={handleDeleteEverywhere}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Delete my key
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
