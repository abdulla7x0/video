import { notFound } from "next/navigation";
import { Search } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SkillCard } from "@/components/skills/skill-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CopyBox } from "@/components/ui/copy-box";
import { EmptyState } from "@/components/ui/empty-state";
import { SkillCardSkeleton } from "@/components/ui/skeleton";
import { Tooltip } from "@/components/ui/tooltip";
import { ALL_SKILLS } from "@/lib/skills/catalog";

const SWATCHES = [
  { name: "Background", token: "#09090B", cls: "bg-background" },
  { name: "Surface", token: "#111114", cls: "bg-surface" },
  { name: "Raised", token: "#18181C", cls: "bg-surface-raised" },
  { name: "Primary Violet", token: "#8B5CF6", cls: "bg-primary" },
  { name: "Pro Gold", token: "#F5B544", cls: "bg-pro" },
  { name: "Success", token: "#22C55E", cls: "bg-success" },
  { name: "Warning", token: "#F59E0B", cls: "bg-warning" },
  { name: "Danger", token: "#EF4444", cls: "bg-danger" },
];

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-content flex-1 space-y-12 px-4 py-12 sm:px-6">
        <div>
          <Badge className="mb-2">Dev Only</Badge>
          <h1 className="font-display text-4xl font-bold text-foreground">SkillReel Design System</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Tokens, typography, states, and reusable components (dark-first with matching light theme).
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-foreground">Colors</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SWATCHES.map((s) => (
              <div key={s.name} className="overflow-hidden rounded-xl border border-border bg-surface">
                <div className={`h-14 ${s.cls}`} />
                <div className="p-2.5 text-xs">
                  <div className="font-semibold text-foreground">{s.name}</div>
                  <div className="font-mono text-muted-foreground">{s.token}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-foreground">Buttons, Badges &amp; Tooltips</h2>
          <Card>
            <CardContent className="flex flex-wrap items-center gap-3 p-6">
              <Button variant="accent">Primary Action</Button>
              <Button variant="outline">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Badge>Default</Badge>
              <Badge variant="pro">Pro</Badge>
              <Badge variant="success">Connected</Badge>
              <Badge variant="warning">Warning</Badge>
              <Badge variant="danger">Error</Badge>
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                What is an API key? <Tooltip content="A private key that lets your browser talk directly to your AI provider." />
              </span>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-foreground">CopyBox</h2>
          <CopyBox value="mkdir -p .claude/skills && unzip -o ~/Downloads/3d-stickman.zip -d .claude/skills/" />
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-foreground">SkillCard &amp; Skeleton</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <SkillCard skill={ALL_SKILLS[0]!} />
            <SkillCard skill={ALL_SKILLS[4]!} />
            <SkillCardSkeleton />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-foreground">Empty State</h2>
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No styles match"
            description="Try removing a filter or searching with another word."
            action={<Button variant="accent" size="sm">Clear filters</Button>}
          />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
