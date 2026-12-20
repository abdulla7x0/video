"use client";

import { useEffect, useMemo, useState } from "react";
import { Filter, Search, X } from "lucide-react";
import { SkillCard } from "@/components/skills/skill-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { filterSkills, getAllToolNames, SKILL_CATEGORIES } from "@/lib/skills/catalog";
import type { SkillDifficulty } from "@/lib/skills/types";
import { SITE_CONFIG } from "@/lib/site-config";
import { Input } from "@/components/ui/input";

const RECENT_KEY = "skillreel.recent_searches";

export function LibraryBrowser({ initialTier = "all" }: { initialTier?: "all" | "free" | "pro" }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [difficulty, setDifficulty] = useState<SkillDifficulty | "all">("all");
  const [tier, setTier] = useState<"all" | "free" | "pro">(initialTier);
  const [tool, setTool] = useState("");
  const [agent, setAgent] = useState("all");
  const [sort, setSort] = useState<"popular" | "new" | "top_rated">("popular");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem("skillreel.step.library", "1");
      const raw = window.localStorage.getItem(RECENT_KEY);
      if (raw) setRecentSearches(JSON.parse(raw) as string[]);
    } catch {
      // ignore
    }
  }, []);

  const recordSearch = (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((x) => x !== clean)].slice(0, 4);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const tools = useMemo(() => getAllToolNames(), []);
  const results = useMemo(
    () => filterSkills({ q, category, difficulty, tier, tool, agent, sort }),
    [q, category, difficulty, tier, tool, agent, sort],
  );

  const clearAll = () => {
    setQ("");
    setCategory("all");
    setDifficulty("all");
    setTier("all");
    setTool("");
    setAgent("all");
  };

  const chips: Array<{ label: string; onRemove: () => void }> = [];
  if (tier !== "all") chips.push({ label: tier === "free" ? "Free only" : "Pro only", onRemove: () => setTier("all") });
  if (category !== "all") {
    const name = SKILL_CATEGORIES.find((c) => c.slug === category)?.name ?? category;
    chips.push({ label: name, onRemove: () => setCategory("all") });
  }
  if (difficulty !== "all") chips.push({ label: difficulty, onRemove: () => setDifficulty("all") });
  if (tool) chips.push({ label: `Tool: ${tool}`, onRemove: () => setTool("") });
  if (agent !== "all") chips.push({ label: `Agent: ${agent}`, onRemove: () => setAgent("all") });

  const filterPanel = (
    <div className="space-y-5 text-xs">
      <div className="space-y-2">
        <div className="font-semibold uppercase tracking-wider text-muted-foreground">Access</div>
        <div className="grid grid-cols-3 gap-1.5">
          {(["all", "free", "pro"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTier(t)}
              className={`rounded-lg border py-1.5 font-medium capitalize transition ${
                tier === t
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-surface-raised text-muted-foreground hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="font-semibold uppercase tracking-wider text-muted-foreground">Category</div>
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`block w-full rounded-lg px-2.5 py-1.5 text-left transition ${
              category === "all" ? "bg-surface-raised text-foreground font-medium" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All styles
          </button>
          {SKILL_CATEGORIES.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCategory(c.slug)}
              className={`block w-full rounded-lg px-2.5 py-1.5 text-left transition ${
                category === c.slug ? "bg-surface-raised text-foreground font-medium" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="font-semibold uppercase tracking-wider text-muted-foreground">Difficulty</label>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as SkillDifficulty | "all")}
          className="h-9 w-full rounded-[10px] border border-border bg-background px-2.5 text-xs text-foreground"
        >
          <option value="all">Any level</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      <div className="space-y-1.5">
        <label className="font-semibold uppercase tracking-wider text-muted-foreground">Tool</label>
        <select
          value={tool}
          onChange={(e) => setTool(e.target.value)}
          className="h-9 w-full rounded-[10px] border border-border bg-background px-2.5 text-xs text-foreground"
        >
          <option value="">Any tool</option>
          {tools.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label className="font-semibold uppercase tracking-wider text-muted-foreground">AI Agent</label>
        <select
          value={agent}
          onChange={(e) => setAgent(e.target.value)}
          className="h-9 w-full rounded-[10px] border border-border bg-background px-2.5 text-xs text-foreground"
        >
          <option value="all">All agents</option>
          {SITE_CONFIG.agents.map((a) => (
            <option key={a.id} value={a.id}>{a.label}</option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Desktop Left Sidebar Filters */}
      <aside className="hidden lg:col-span-3 lg:block">
        <div className="sticky top-24 rounded-2xl border border-border bg-surface p-5">
          {filterPanel}
        </div>
      </aside>

      {/* Main Content */}
      <div className="space-y-5 lg:col-span-9">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onBlur={() => recordSearch(q)}
              onKeyDown={(e) => e.key === "Enter" && recordSearch(q)}
              placeholder="Search styles (e.g. stickman, Vox, captions)..."
              className="rounded-[10px] pl-9"
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="lg:hidden h-10"
              onClick={() => setMobileOpen((v) => !v)}
            >
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              Filters
            </Button>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "popular" | "new" | "top_rated")}
              aria-label="Sort skills"
              className="h-10 rounded-[10px] border border-border bg-surface px-3 text-xs text-foreground"
            >
              <option value="popular">Popular</option>
              <option value="new">Newest</option>
              <option value="top_rated">Top rated</option>
            </select>
          </div>
        </div>

        {/* Recent searches */}
        {recentSearches.length > 0 && !q ? (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <span>Recent:</span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQ(term)}
                className="rounded-full border border-border bg-surface px-2.5 py-0.5 hover:text-foreground"
              >
                {term}
              </button>
            ))}
          </div>
        ) : null}

        {/* Mobile filter panel */}
        {mobileOpen ? (
          <div className="rounded-2xl border border-border bg-surface p-5 lg:hidden">
            {filterPanel}
          </div>
        ) : null}

        {/* Active removable chips */}
        {chips.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={c.onRemove}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
              >
                <span>{c.label}</span>
                <X className="h-3 w-3" />
              </button>
            ))}
            <button type="button" onClick={clearAll} className="text-xs text-muted-foreground hover:text-foreground">
              Clear all
            </button>
          </div>
        ) : null}

        <div className="text-xs text-muted-foreground">
          Showing <strong className="text-foreground">{results.length}</strong> style skill{results.length === 1 ? "" : "s"}
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No styles match"
            description="Try removing a filter or searching for a simpler word like 3D, captions, or documentary."
            action={
              <Button variant="accent" size="sm" onClick={clearAll}>
                Clear all filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((skill) => (
              <SkillCard key={skill.slug} skill={skill} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
