"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  PLATFORM_CONNECTION_GUIDES,
  type PlatformConnectionProviderId,
} from "@/lib/connections/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

interface ConnectionMeta {
  provider: PlatformConnectionProviderId;
  key_preview: string;
  status: "unverified" | "connected" | "invalid" | "revoked";
  last_validated_at: string | null;
  last_error: string | null;
}

export function ConnectionsManager() {
  const { showToast } = useToast();
  const [saved, setSaved] = useState<Record<string, ConnectionMeta>>({});
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [openHelp, setOpenHelp] = useState<Record<string, boolean>>({ fal: true, llm: true });
  const [busy, setBusy] = useState<string | null>(null);
  const [loadNotice, setLoadNotice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, { kind: "ok" | "err"; msg: string }>>({});

  const load = async () => {
    try {
      const res = await fetch("/api/v1/connections");
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setLoadNotice(
          res.status === 401
            ? "Sign in to save and test your API connections securely."
            : res.status === 503
              ? "Supabase is not configured yet — add your .env.local keys to persist connections."
              : data?.error?.message ?? null,
        );
        return;
      }
      setLoadNotice(null);
      const map: Record<string, ConnectionMeta> = {};
      for (const row of data.connections ?? []) {
        map[row.provider] = row;
      }
      setSaved(map);
    } catch {
      setLoadNotice("Could not reach the server to check connections.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSaveAndTest = async (provider: PlatformConnectionProviderId) => {
    const apiKey = inputs[provider]?.trim() ?? "";
    if (!apiKey) {
      setFeedback((f) => ({ ...f, [provider]: { kind: "err", msg: "Paste your API key first." } }));
      return;
    }

    setBusy(provider);
    setFeedback((f) => ({ ...f, [provider]: { kind: "ok", msg: "Saving securely..." } }));

    try {
      const saveRes = await fetch("/api/v1/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, apiKey }),
      });
      const saveData = await saveRes.json().catch(() => null);
      if (!saveRes.ok) {
        setFeedback((f) => ({
          ...f,
          [provider]: { kind: "err", msg: saveData?.error?.message ?? "Failed to save key." },
        }));
        return;
      }

      // Immediately clear input so raw key never lingers in DOM state.
      setInputs((prev) => ({ ...prev, [provider]: "" }));
      setSaved((prev) => ({ ...prev, [provider]: saveData.connection }));

      // Run server-side connection verification.
      const testRes = await fetch("/api/v1/connections/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const testData = await testRes.json().catch(() => null);
      setFeedback((f) => ({
        ...f,
        [provider]: {
          kind: testData?.ok ? "ok" : "err",
          msg: testData?.message ?? testData?.error?.message ?? "Key saved (could not verify right now).",
        },
      }));
      if (testData?.ok) showToast(`${provider} connected and verified!`);
      void load();
    } finally {
      setBusy(null);
    }
  };

  const handleTestOnly = async (provider: PlatformConnectionProviderId) => {
    setBusy(provider);
    try {
      const testRes = await fetch("/api/v1/connections/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const testData = await testRes.json().catch(() => null);
      setFeedback((f) => ({
        ...f,
        [provider]: {
          kind: testData?.ok ? "ok" : "err",
          msg: testData?.message ?? testData?.error?.message ?? "Verification failed.",
        },
      }));
      void load();
    } finally {
      setBusy(null);
    }
  };

  const handleRevoke = async (provider: PlatformConnectionProviderId) => {
    setBusy(provider);
    try {
      await fetch("/api/v1/connections", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      setSaved((prev) => {
        const next = { ...prev };
        delete next[provider];
        return next;
      });
      setFeedback((f) => ({ ...f, [provider]: { kind: "ok", msg: "Key revoked and deleted from our server." } }));
      showToast("Connection revoked", "info");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Friendly plain-English security & billing explainer */}
      <div className="flex items-start gap-3.5 rounded-2xl border border-success/30 bg-success/10 p-5 text-sm">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
        <div className="space-y-1">
          <p className="font-semibold text-foreground">
            Your API keys are encrypted on our server — never shown in your browser.
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Providers bill your own account directly for image, video, and voice generation. We decrypt keys only inside authorized server-side workers while building your video, and you can replace or revoke any key at any time.
          </p>
        </div>
      </div>

      {loadNotice ? (
        <div className="rounded-xl border border-warning/35 bg-warning/10 px-4 py-3 text-xs text-warning">
          {loadNotice}
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        {PLATFORM_CONNECTION_GUIDES.map((guide) => {
          const meta = saved[guide.id];
          const isOpen = Boolean(openHelp[guide.id]);
          const fb = feedback[guide.id];
          const isBusy = busy === guide.id;

          return (
            <Card key={guide.id} className="bg-surface flex flex-col justify-between">
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-foreground">{guide.name}</h2>
                      {guide.requiredForLaunch ? (
                        <Badge className="text-[10px]">Recommended</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">Optional TTS</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {guide.capabilityLabel} · Setup {guide.setupTimeLabel}
                    </p>
                  </div>

                  {meta?.status === "connected" ? (
                    <Badge variant="success">Connected</Badge>
                  ) : meta?.status === "invalid" ? (
                    <Badge variant="danger">Invalid key</Badge>
                  ) : meta ? (
                    <Badge variant="warning">Saved</Badge>
                  ) : (
                    <Badge variant="outline">Not set</Badge>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-foreground">{guide.whatItPowers}</p>
                <p className="rounded-lg border border-border bg-surface-raised px-3 py-2 text-[11px] text-muted-foreground">
                  <strong className="text-foreground">Cost note:</strong> {guide.costDisclosure}
                </p>

                {/* Input + actions */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="inline-flex items-center gap-1.5 font-medium text-foreground">
                      <KeyRound className="h-3.5 w-3.5 text-primary" />
                      {meta ? `Replace key (${meta.key_preview})` : "Paste your API key"}
                    </label>
                    <a
                      href={guide.dashboardUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      Get key <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <Input
                    type="password"
                    value={inputs[guide.id] ?? ""}
                    onChange={(e) => setInputs((prev) => ({ ...prev, [guide.id]: e.target.value }))}
                    placeholder={meta ? "Enter new key to replace saved key" : guide.keyPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleSaveAndTest(guide.id)}
                      >
                        {isBusy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                        Save &amp; Test
                      </Button>
                      {meta ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handleTestOnly(guide.id)}
                        >
                          Re-test
                        </Button>
                      ) : null}
                    </div>
                    {meta ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        className="text-danger hover:bg-danger/10"
                        onClick={() => void handleRevoke(guide.id)}
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Revoke
                      </Button>
                    ) : null}
                  </div>
                </div>

                {fb ? (
                  <div
                    className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                      fb.kind === "ok"
                        ? "border-success/30 bg-success/10 text-success"
                        : "border-danger/30 bg-danger/10 text-danger"
                    }`}
                  >
                    {fb.kind === "ok" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>{fb.msg}</span>
                  </div>
                ) : meta?.last_error ? (
                  <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                    {meta.last_error}
                  </div>
                ) : null}

                {/* Expandable easy step-by-step setup help */}
                <div className="border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => setOpenHelp((prev) => ({ ...prev, [guide.id]: !isOpen }))}
                    className="flex w-full items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <HelpCircle className="h-3.5 w-3.5 text-primary" />
                      Easy step-by-step setup help
                    </span>
                    {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>

                  {isOpen ? (
                    <div className="mt-3 space-y-3 rounded-xl border border-border bg-background p-3.5 text-xs">
                      <ol className="space-y-1.5 text-foreground">
                        {guide.steps.map((s, i) => (
                          <li key={s} className="flex gap-2">
                            <span className="font-mono font-semibold text-primary">{i + 1}.</span>
                            <span>{s}</span>
                          </li>
                        ))}
                      </ol>
                      <div className="border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                        <strong className="text-foreground">Troubleshooting:</strong>
                        <ul className="mt-1 space-y-1">
                          {guide.troubleshooting.map((tip) => (
                            <li key={tip}>• {tip}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
