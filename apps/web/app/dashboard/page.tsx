import Link from "next/link";
import { ArrowRight, Clock, Coins, Film, FolderKanban, Sparkles } from "lucide-react";
import { getAllStudios } from "@ai-video-studio/studio-config";
import { StudioVisual } from "@/components/studio-visual";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IntegrationNotice } from "@/components/ui/integration-notice";

const STATS = [
  { label: "Remaining credits", value: "—", hint: "Phase 9 ledger", icon: Coins },
  { label: "Total projects", value: "0", hint: "No database yet", icon: FolderKanban },
  { label: "Completed videos", value: "0", hint: "No exports yet", icon: Film },
  { label: "Processing videos", value: "0", hint: "Queue idle", icon: Clock },
] as const;

export default function DashboardOverviewPage() {
  const mvpStudios = getAllStudios().filter((s) => s.releaseTarget === "mvp");

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Creator Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage video projects, reference media, credits, and rendered exports.
          </p>
        </div>
        <Link href="/dashboard/create" className={buttonVariants({ variant: "accent", size: "lg" })}>
          <Sparkles className="h-4 w-4" />
          Quick create
        </Link>
      </div>

      <IntegrationNotice
        title="Dashboard UI preview"
        description="Live user sessions, project queries, generation jobs, and credit balances connect across Phases 3–9."
        phase="Phases 3–9"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{stat.label}</span>
                  <Icon className="h-4 w-4 text-secondary" />
                </div>
                <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
                  {stat.value}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">{stat.hint}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Recent projects</CardTitle>
            <CardDescription>Your latest drafts, active renders, and finished exports.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/40 px-6 py-12 text-center">
              <FolderKanban className="mb-3 h-8 w-8 text-muted-foreground/70" />
              <p className="text-sm font-medium text-foreground">No projects yet</p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Walk through the 6-stage creation workspace to preview how a project is configured.
              </p>
              <Link
                href="/dashboard/create"
                className={buttonVariants({ variant: "secondary", size: "sm", className: "mt-4" })}
              >
                Open creation workspace
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent generation activity</CardTitle>
            <CardDescription>Real job stages will stream here in Phase 7.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-dashed border-border bg-background/40 px-4 py-10 text-center text-xs text-muted-foreground">
              No generation events recorded.
            </div>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">MVP target studios</h2>
          <Link href="/studios" className="text-xs text-secondary hover:underline">
            View all 7 studios →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {mvpStudios.map((studio) => (
            <Card key={studio.slug} className="overflow-hidden">
              <div className="p-3 pb-0">
                <StudioVisual slug={studio.slug} className="aspect-[16/8] w-full" />
              </div>
              <CardContent className="flex items-center justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">{studio.name}</h3>
                    <Badge variant="muted">Pending</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{studio.tagline}</p>
                </div>
                <Link
                  href={`/dashboard/create?studio=${studio.slug}`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
