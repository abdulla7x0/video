import { getAllStudios } from "@ai-video-studio/studio-config";
import { getServerEnvReadiness } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const studios = getAllStudios();
  const readiness = getServerEnvReadiness();

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-8 px-6 py-16">
      <header className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-widest text-secondary">
          Phase 1 — Foundation
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-foreground">
          AI Video Studio
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Monorepo architecture, shared packages, TypeScript configuration, and environment
          validation are initialized. Full website UI and design system begin in Phase 2.
        </p>
      </header>

      <section className="rounded-lg border border-border bg-surface p-6">
        <h2 className="mb-4 text-sm font-medium text-foreground">
          Configured Studio Definitions ({studios.length})
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {studios.map((studio) => (
            <li
              key={studio.slug}
              className="rounded-md border border-border bg-background/60 px-4 py-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">{studio.name}</span>
                <span className="rounded bg-muted px-2 py-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                  {studio.operational ? "active" : "pending"}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{studio.tagline}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-lg border border-border bg-surface p-6">
        <h2 className="mb-3 text-sm font-medium text-foreground">Environment Readiness</h2>
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
          {Object.entries(readiness.groups).map(([group, ready]) => (
            <div
              key={group}
              className="flex items-center justify-between rounded border border-border bg-background/60 px-3 py-2"
            >
              <span className="text-muted-foreground">{group}</span>
              <span className={ready ? "text-emerald-400" : "text-amber-400"}>
                {ready ? "set" : "unset"}
              </span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
