"use client";

import { useState } from "react";
import Link from "next/link";
import { FolderKanban, Search, Sparkles } from "lucide-react";
import { getAllStudios } from "@ai-video-studio/studio-config";
import type { StudioSlug } from "@ai-video-studio/shared-types";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { IntegrationNotice } from "@/components/ui/integration-notice";
import { cn } from "@/lib/utils";

export default function ProjectsPage() {
  const studios = getAllStudios();
  const [search, setSearch] = useState("");
  const [studioFilter, setStudioFilter] = useState<StudioSlug | "all">("all");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">My Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Search, filter, duplicate, reopen, or delete your video projects.
          </p>
        </div>
        <Link href="/dashboard/create" className={buttonVariants({ variant: "accent", size: "sm" })}>
          <Sparkles className="h-3.5 w-3.5" />
          New project
        </Link>
      </div>

      <IntegrationNotice
        title="Project persistence pending"
        description="Supabase `projects` table, RLS policies, and `/api/v1/projects` CRUD endpoints connect in Phase 3."
        phase="Phase 3"
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by title or prompt..."
            className="pl-9"
          />
        </div>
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

      <Card>
        <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <FolderKanban className="mb-3 h-9 w-9 text-muted-foreground/70" />
          <p className="text-sm font-medium text-foreground">No saved projects yet</p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            {search || studioFilter !== "all"
              ? "No projects match your current filter. Project storage is not connected yet."
              : "Create your first draft once database persistence is connected in Phase 3."}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
