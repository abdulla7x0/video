"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, FileText, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface SavedScriptRow {
  id: string;
  skill_slug: string;
  title: string;
  topic: string;
  target_length: string;
  tone: string;
  language: string;
  updated_at: string;
  content_markdown: string;
  scenes: unknown[];
}

export default function MyScriptsPage() {
  const [scripts, setScripts] = useState<SavedScriptRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = async (query = "") => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/v1/scripts?q=${encodeURIComponent(query)}`);
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setScripts([]);
        setErrorMsg(
          res.status === 401
            ? "Sign in to view and manage scripts saved to your account."
            : res.status === 503
              ? "Supabase is not configured yet—connect your database to persist account scripts."
              : data?.error?.message ?? "Failed to load scripts.",
        );
      } else {
        setScripts(data?.scripts ?? []);
      }
    } catch {
      setErrorMsg("Network error loading scripts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/v1/scripts/${id}`, { method: "DELETE" });
    if (res.ok) setScripts((prev) => prev.filter((s) => s.id !== id));
  };

  const handleDuplicate = async (script: SavedScriptRow) => {
    const res = await fetch("/api/v1/scripts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        skillSlug: script.skill_slug,
        title: `${script.title} (Copy)`,
        topic: script.topic,
        targetLength: script.target_length,
        tone: script.tone,
        language: script.language,
        scenes: Array.isArray(script.scenes) ? script.scenes : [],
        contentMarkdown: script.content_markdown,
      }),
    });
    if (res.ok) void load(q);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">My Scripts</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Saved scripts are stored in your account (never your API key). Free plans store up to 10 scripts; Pro is unlimited.
            </p>
          </div>
          <Link href="/studio" className={buttonVariants({ variant: "accent" })}>
            <Plus className="mr-2 h-4 w-4" />
            New script
          </Link>
        </div>

        <div className="mb-6 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void load(q)}
              placeholder="Search scripts by title, topic, or style skill..."
              className="pl-9"
            />
          </div>
          <button
            type="button"
            onClick={() => void load(q)}
            className="rounded-lg border border-border bg-card px-4 text-sm font-medium hover:border-primary/40"
          >
            Search
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading saved scripts...
          </div>
        ) : errorMsg ? (
          <Card>
            <CardContent className="space-y-4 p-8 text-center">
              <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{errorMsg}</p>
              <div className="flex justify-center gap-3">
                <Link href="/login" className={buttonVariants({ variant: "accent", size: "sm" })}>
                  Sign in
                </Link>
                <Link href="/studio" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Open Script Studio
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : scripts.length === 0 ? (
          <Card>
            <CardContent className="space-y-4 p-12 text-center">
              <FileText className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">No saved scripts yet</p>
              <p className="text-xs text-muted-foreground">
                Generate your first style-matched video script in Script Studio using your own API key.
              </p>
              <Link href="/studio" className={buttonVariants({ variant: "accent", size: "sm" })}>
                Go to Script Studio
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {scripts.map((s) => (
              <Card key={s.id} className="flex flex-col justify-between transition hover:border-primary/40">
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline">{s.skill_slug}</Badge>
                    <span className="text-[11px] text-muted-foreground">{s.target_length}</span>
                  </div>
                  <div>
                    <h2 className="line-clamp-1 font-semibold text-foreground">{s.title}</h2>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{s.topic}</p>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <Link
                      href={`/studio?script=${s.id}`}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Reopen in Studio
                    </Link>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleDuplicate(s)}
                        className="rounded p-1.5 text-muted-foreground hover:bg-surface hover:text-foreground"
                        title="Duplicate script"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(s.id)}
                        className="rounded p-1.5 text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
                        title="Delete script"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
