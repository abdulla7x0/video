"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FolderKanban, Search, Sparkles, Trash2 } from "lucide-react";
import { getAllStudios } from "@ai-video-studio/studio-config";
import type { ProjectRow } from "@ai-video-studio/database";
import type { StudioSlug } from "@ai-video-studio/shared-types";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";
import { cn } from "@/lib/utils";

export default function ProjectsPage() {
  const studios = getAllStudios();
  const [search, setSearch] = useState("");
  const [studioFilter, setStudioFilter] = useState<StudioSlug | "all">("all");
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/v1/projects");
        const data = (await res.json()) as {
          projects?: ProjectRow[];
          error?: { code?: string; message?: string };
        };
        if (!active) return;
        if (!res.ok) {
          setNotice(data.error?.message ?? "Unable to load projects.");
          return;
        }
        setProjects(data.projects ?? []);
      } catch {
        if (active) setNotice("Could not reach /api/v1/projects.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(id: string) {
    const res = await fetch(`/api/v1/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProjects((prev) => prev.filter((item) => item.id !== id));
    }
  }

  const filtered = projects.filter((project) => {
    const matchesStudio = studioFilter === "all" || project.studio_slug === studioFilter;
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      project.title.toLowerCase().includes(query) ||
      project.prompt.toLowerCase().includes(query);
    return matchesStudio && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">My Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Search, filter, reopen, or delete your saved video projects.
          </p>
        </div>
        <Link href="/dashboard/create" className={buttonVariants({ variant: "accent", size: "sm" })}>
          <Sparkles className="h-3.5 w-3.5" />
          New project
        </Link>
      </div>

      {notice ? (
        <IntegrationNotice
          title="Projects API notice"
          description={notice}
          phase="Phase 3"
        />
      ) : null}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects by title or prompt..."
          className="pl-9"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStudioFilter("all")}
          className={cn(
            "rounded-full border px-3 py-1 text-xs transition-colors",
            studioFilter === "all"
              ? "border-primary bg-primary/15 text-foreground"
              : "border-border bg-surface text-muted-foreground hover:text-foreground",
          )}
        >
          All studios
        </button>
        {studios.map((studio) => (
          <button
            key={studio.slug}
            type="button"
            onClick={() => setStudioFilter(studio.slug)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              studioFilter === studio.slug
                ? "border-primary bg-primary/15 text-foreground"
                : "border-border bg-surface text-muted-foreground hover:text-foreground",
            )}
          >
            {studio.name.replace(" Studio", "")}
          </button>
        ))}
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-12 text-center text-xs text-muted-foreground">
            Loading projects...
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <FolderKanban className="mb-3 h-9 w-9 text-muted-foreground/70" />
            <p className="text-sm font-medium text-foreground">No saved projects</p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              {notice
                ? "Connect Supabase in .env.local and sign in to store and manage projects."
                : search || studioFilter !== "all"
                  ? "No projects match your current filter."
                  : "Save your first draft from the creation workspace."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((project) => (
            <Card key={project.id}>
              <CardContent className="flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">{project.title}</h3>
                    <p className="mt-0.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                      {project.studio_slug ?? "unassigned"}
                    </p>
                  </div>
                  <Badge variant="muted">{project.status}</Badge>
                </div>
                <p className="line-clamp-2 text-xs text-muted-foreground">{project.prompt}</p>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-muted-foreground">
                    Updated {new Date(project.updated_at).toLocaleDateString()}
                  </span>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(project.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
