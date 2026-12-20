"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Loader2,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { saveBrowserByokConfig, type StoredByokConfig } from "@/lib/byok/browser-vault";
import { testByokConnection } from "@/lib/byok/client-runner";
import { BYOK_PROVIDERS, getByokProvider, type ByokProviderId } from "@/lib/byok/providers";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ConnectAiModal({
  open,
  onClose,
  onConnected,
}: {
  open: boolean;
  onClose: () => void;
  onConnected: (cfg: StoredByokConfig) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [provider, setProvider] = useState<ByokProviderId>("gemini");
  const [model, setModel] = useState<string>("gemini-2.5-flash");
  const [apiKey, setApiKey] = useState<string>("");
  const [customBaseUrl, setCustomBaseUrl] = useState("http://localhost:11434/v1");
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "err"; message: string } | null>(null);

  const def = getByokProvider(provider);

  const pickProvider = (id: ByokProviderId) => {
    setProvider(id);
    const next = getByokProvider(id);
    setModel(next.models[0]?.id ?? "");
    setCustomBaseUrl(next.defaultBaseUrl);
    setStatus(null);
    setStep(2);
  };

  const handleTestAndSave = async () => {
    if (!apiKey.trim() && provider !== "custom") {
      setStatus({ kind: "err", message: "Paste your API key above first." });
      return;
    }
    setTesting(true);
    setStatus(null);
    const res = await testByokConnection({
      provider,
      model,
      apiKey: apiKey.trim(),
      customBaseUrl: provider === "custom" ? customBaseUrl : undefined,
    });
    setTesting(false);
    if (!res.ok) {
      setStatus({ kind: "err", message: res.message });
      return;
    }

    setSaving(true);
    try {
      const saved = await saveBrowserByokConfig({
        provider,
        model,
        apiKey: apiKey.trim(),
        customBaseUrl: provider === "custom" ? customBaseUrl : undefined,
        syncEnabled: false,
      });
      window.dispatchEvent(new Event("skillreel:byok-changed"));
      setStatus({ kind: "ok", message: res.message });
      setApiKey("");
      onConnected(saved);
      setTimeout(onClose, 700);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Connect your AI · Step ${step} of 3`}
      description="Your key stays encrypted in your browser. We never see it."
      maxWidth="max-w-lg"
    >
      {/* Step progress dots */}
      <div className="mb-5 flex gap-1.5">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className={`h-1 flex-1 rounded-full transition-colors ${
              n <= step ? "bg-primary" : "bg-border"
            }`}
          />
        ))}
      </div>

      {step === 1 ? (
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Choose your AI provider</p>
          <div className="space-y-2">
            {BYOK_PROVIDERS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => pickProvider(p.id)}
                className="flex w-full items-center justify-between rounded-xl border border-border bg-surface-raised p-3.5 text-left transition hover:border-primary/50"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{p.name}</span>
                    {p.freeTierNote ? (
                      <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
                        {p.freeTierNote}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{p.description}</p>
                </div>
                <ArrowRight className="ml-3 h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">Where do I get a {def.shortName} key?</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Think of an API key like a private password that lets your browser talk directly to {def.name}. You pay them directly—usually a fraction of a cent per script—and zero markup to us.
            </p>
          </div>
          <ol className="space-y-2 rounded-xl border border-border bg-surface-raised p-4 text-xs text-foreground">
            <li>1. Click the link below to open {def.name}&apos;s key page.</li>
            <li>2. Sign in and click <strong>Create API Key</strong>.</li>
            <li>3. Copy the key once and come right back here (takes ~20 seconds).</li>
          </ol>
          <a
            href={def.docsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-primary/40 bg-primary/10 text-xs font-semibold text-primary hover:bg-primary/15"
          >
            Open {def.shortName} key page
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <div className="flex justify-between pt-2">
            <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back
            </Button>
            <Button variant="accent" size="sm" onClick={() => setStep(3)}>
              I have my key <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">{def.name} API Key</label>
            <Input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={def.keyPlaceholder}
              autoComplete="off"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="h-10 w-full rounded-[10px] border border-border bg-background px-3 text-sm text-foreground"
            >
              {def.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} {m.note ? `— ${m.note}` : ""}
                </option>
              ))}
            </select>
          </div>

          {provider === "custom" ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Base URL</label>
              <Input value={customBaseUrl} onChange={(e) => setCustomBaseUrl(e.target.value)} />
            </div>
          ) : null}

          <div className="flex items-start gap-2 rounded-xl border border-success/25 bg-success/10 p-3 text-xs text-success">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Your key stays encrypted in your browser only. We never see or log it.</span>
          </div>

          {status ? (
            <div
              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                status.kind === "ok"
                  ? "border-success/30 bg-success/10 text-success"
                  : "border-danger/30 bg-danger/10 text-danger"
              }`}
            >
              {status.kind === "ok" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{status.message}</span>
            </div>
          ) : null}

          <div className="flex justify-between pt-2">
            <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back
            </Button>
            <Button variant="accent" size="sm" disabled={testing || saving} onClick={() => void handleTestAndSave()}>
              {testing || saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Test &amp; Connect
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
