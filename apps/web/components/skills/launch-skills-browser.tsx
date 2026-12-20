"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { LaunchSkillCard } from "@/components/skills/launch-skill-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  filterLaunchSkills,
  LAUNCH_CATEGORIES,
  type LaunchAccessLevel,
  type LaunchVideoFormat,
} from "@/lib/skills/launch-catalog";

export function LaunchSkillsBrowser({
  initialFormat = "all",
  initialAccess = "all",
}: {
  initialFormat?: "all" | LaunchVideoFormat;
  initialAccess?: "all" | LaunchAccessLevel;
}) {
  const [q, setQ] = useState("");
  const [format, setFormat] = useState<"all" | LaunchVideoFormat>(initialFormat);
  const [access, setAccess] = useState<"all" | LaunchAccessLevel>(initialAccess);
  const [category, setCategory] = useState("all");

  const results = useMemo(
    () => filterLaunchSkills({ q, format, access, category }),
    [q, format, access, category],
  );

  const reset = () => {
    setQ("");
    setFormat("all");
    setAccess("all");
    setCategory("all");
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-2xl border border-border bg-surface p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search skills (history, stickman, facts, science)..."
            className="pl-9"
          />
        </div>

        <div className="flex gap-1.5 md:col-span-3">
          {(
            [
              { id: "all", label: "All" },
              { id: "short_form", label: "Shorts" },
              { id: "long_form", label: "Long-form" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormat(f.id)}
              className={`flex-1 rounded-[10px] border px-2.5 text-xs font-medium transition ${
                format === f.id
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-surface-raised text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          value={access}
          onChange={(e) => setAccess(e.target.value as "all" | LaunchAccessLevel)}
          className="h-10 rounded-[10px] border border-border bg-background px-3 text-xs text-foreground md:col-span-2"
        >
          <option value="all">Free &amp; Premium</option>
          <option value="free">Free only (4)</option>
          <option value="premium">Premium only (6)</option>
        </select>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-[10px] border border-border bg-background px-3 text-xs text-foreground md:col-span-2"
        >
          <option value="all">All categories</option>
          {LAUNCH_CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Showing <strong className="text-foreground">{results.length}</strong> launch skill{results.length === 1 ? "" : "s"}
        </span>
        <span className="italic">Original skill concepts · Live demos unlocked after real provider tests</span>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="No matching skills"
          description="Try clearing your search or switching format/access filters."
          action={<Button variant="accent" size="sm" onClick={reset}>Reset filters</Button>}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((skill) => (
            <LaunchSkillCard key={skill.slug} skill={skill} />
          ))}
        </div>
      )}
    </div>
  );
}
