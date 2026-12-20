"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, FileArchive, Loader2, Upload, XCircle } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SKILL_CATEGORIES } from "@/lib/skills/catalog";
import { validateZipBuffer, type ZipValidationReport } from "@/lib/zip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function SubmitSkillPage() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [categorySlug, setCategorySlug] = useState("3d-video");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");
  const [toolsText, setToolsText] = useState("Remotion, FFmpeg");
  const [scriptTemplate, setScriptTemplate] = useState('{\n  "title": "",\n  "hook": "",\n  "cta": "",\n  "scenes": []\n}');
  const [scriptRules, setScriptRules] = useState("Keep narration punchy and visually concrete.");
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<ZipValidationReport | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ kind: "ok" | "err"; message: string } | null>(null);

  const handleFileChange = async (picked: File | null) => {
    setFile(picked);
    setResult(null);
    if (!picked) {
      setReport(null);
      return;
    }
    const bytes = new Uint8Array(await picked.arrayBuffer());
    setReport(validateZipBuffer(bytes));
  };

  const handleSubmit = async (status: "draft" | "pending_review") => {
    if (!file || !report?.valid) {
      setResult({ kind: "err", message: "Upload a valid ZIP package containing SKILL.md first." });
      return;
    }
    setSubmitting(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("package", file);
      fd.append(
        "metadata",
        JSON.stringify({
          name,
          slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
          tagline,
          description,
          categorySlug,
          difficulty,
          isPremium: false,
          toolsRequired: toolsText.split(",").map((s) => s.trim()).filter(Boolean),
          hasPaidExternalApis: false,
          scriptTemplate,
          scriptRules,
          status,
        }),
      );
      const res = await fetch("/api/v1/submissions", { method: "POST", body: fd });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setResult({
          kind: "err",
          message:
            res.status === 401
              ? "Sign in to submit a skill for review."
              : data?.error?.message ?? "Submission failed.",
        });
      } else {
        setResult({
          kind: "ok",
          message: `Skill "${data.skill.slug}" saved with status: ${data.skill.status} (scan: ${data.validation.scanStatus}).`,
        });
      }
    } catch {
      setResult({ kind: "err", message: "Network error submitting skill." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Submit a Skill</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Upload a ZIP package containing <code>SKILL.md</code>. Every submission undergoes automated path/safety checks and manual admin review before publication.
          </p>
        </div>

        <Card>
          <CardContent className="space-y-5 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Skill Name</label>
                <Input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slug) {
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
                    }
                  }}
                  placeholder="e.g. Kinetic Typography Explainer"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Slug</label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="kinetic-typography" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Tagline</label>
              <Input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="One crisp sentence explaining what video style this makes." />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Full Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                placeholder="Explain outputs, workflow, required tools, and limitations honestly..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Category</label>
                <select
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-xs text-foreground"
                >
                  {SKILL_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as "beginner" | "intermediate" | "advanced")}
                  className="flex h-10 w-full rounded-lg border border-border bg-background px-3 text-xs text-foreground"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Tools Required</label>
                <Input value={toolsText} onChange={(e) => setToolsText(e.target.value)} placeholder="Remotion, FFmpeg" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">script_template (for Script Studio)</label>
                <textarea
                  value={scriptTemplate}
                  onChange={(e) => setScriptTemplate(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">script_rules (system prompt rules)</label>
                <textarea
                  value={scriptRules}
                  onChange={(e) => setScriptRules(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
                />
              </div>
            </div>

            {/* ZIP Upload & Instant Structure Validation */}
            <div className="space-y-3 rounded-xl border border-dashed border-border bg-surface/40 p-5">
              <label className="flex cursor-pointer flex-col items-center gap-2 text-center">
                <Upload className="h-6 w-6 text-primary" />
                <span className="text-sm font-medium text-foreground">
                  {file ? file.name : "Click to choose your skill .zip package"}
                </span>
                <span className="text-xs text-muted-foreground">
                  Max 50 MB · Must include SKILL.md · No binaries, .env, or path traversal
                </span>
                <input
                  type="file"
                  accept=".zip,application/zip"
                  className="sr-only"
                  onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
                />
              </label>

              {report ? (
                <div className="space-y-2 border-t border-border pt-3 text-xs">
                  <div className="flex items-center gap-2 font-semibold">
                    {report.valid ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span className="text-emerald-500">
                          Valid ZIP ({report.entries.length} files · SKILL.md found)
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 text-red-400" />
                        <span className="text-red-400">Validation failed</span>
                      </>
                    )}
                  </div>
                  {report.errors.map((err) => (
                    <div key={err} className="text-red-400">• {err}</div>
                  ))}
                  {report.warnings.map((w) => (
                    <div key={w} className="flex items-start gap-1.5 text-amber-400">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{w}</span>
                    </div>
                  ))}
                  {report.entries.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {report.entries.slice(0, 8).map((entry) => (
                        <span key={entry.path} className="inline-flex items-center gap-1 rounded bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground border border-border">
                          <FileArchive className="h-3 w-3" />
                          {entry.path}
                        </span>
                      ))}
                      {report.entries.length > 8 ? (
                        <span className="text-[10px] text-muted-foreground">+{report.entries.length - 8} more</span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {result ? (
              <div className={`rounded-lg border px-3.5 py-2.5 text-xs ${result.kind === "ok" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500" : "border-red-500/30 bg-red-500/10 text-red-400"}`}>
                {result.message}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="outline" disabled={submitting} onClick={() => void handleSubmit("draft")}>
                Save Draft
              </Button>
              <Button variant="accent" disabled={submitting} onClick={() => void handleSubmit("pending_review")}>
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Submit for Admin Review
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
