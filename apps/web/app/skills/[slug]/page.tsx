import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Crown, FileCode2, Film, KeyRound, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { LaunchSkillCard, LaunchSkillPreview } from "@/components/skills/launch-skill-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SITE_CONFIG } from "@/lib/site-config";
import { getLaunchSkillBySlug, LAUNCH_SKILLS } from "@/lib/skills/launch-catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const skill = getLaunchSkillBySlug(slug);
  if (!skill) return { title: `Skill Not Found — ${SITE_CONFIG.name}` };
  return {
    title: `${skill.title} — ${SITE_CONFIG.name}`,
    description: skill.tagline,
  };
}

export default async function SkillDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const skill = getLaunchSkillBySlug(slug);
  if (!skill) notFound();

  const related = LAUNCH_SKILLS.filter(
    (s) => s.slug !== skill.slug && s.format === skill.format,
  ).slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-content flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/skills"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Explore Skills
        </Link>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="overflow-hidden rounded-2xl border border-border">
              <LaunchSkillPreview skill={skill} controls className="h-64 w-full sm:h-80" />
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {skill.accessLevel === "premium" ? (
                  <Badge variant="pro">
                    <Crown className="h-3 w-3" /> Premium
                  </Badge>
                ) : (
                  <Badge className="border-success/40 bg-success/15 text-success">Free Starter</Badge>
                )}
                <Badge variant="outline">{skill.format === "short_form" ? "Short-form (9:16)" : "Long-form (16:9)"}</Badge>
                <Badge variant="outline">{skill.category}</Badge>
                <Badge variant="outline" className="font-mono">v{skill.version}</Badge>
              </div>
              <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
                {skill.title}
              </h1>
              <p className="text-base leading-relaxed text-muted-foreground">{skill.description}</p>
            </div>

            <Card>
              <CardContent className="space-y-3 p-6">
                <h2 className="text-sm font-semibold text-foreground">Production workflow steps</h2>
                <ol className="space-y-2 text-sm text-foreground">
                  {skill.workflowSteps.map((step, i) => (
                    <li key={step} className="flex items-start gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-xs font-bold text-primary">
                        {i + 1}
                      </span>
                      <span className="pt-0.5">{step}</span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            <div className="grid gap-5 md:grid-cols-2">
              <Card>
                <CardContent className="space-y-3 p-5">
                  <h3 className="text-sm font-semibold text-foreground">Outputs &amp; deliverables</h3>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    {skill.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-3 p-5">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <FileCode2 className="h-4 w-4 text-primary" />
                    Declarative skill package
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Treated strictly as untrusted data — no uploaded scripts are executed on the server.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {skill.packageFiles.map((f) => (
                      <span key={f} className="rounded border border-border bg-surface-raised px-2 py-0.5 font-mono text-[10px] text-foreground">
                        {f}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* RIGHT SIDEBAR */}
          <aside className="space-y-4 lg:col-span-4">
            <Card className="bg-surface">
              <CardContent className="space-y-4 p-5">
                <Link
                  href={`/create?skill=${skill.slug}`}
                  className={buttonVariants({ variant: "accent", size: "lg", className: "w-full active:scale-[0.98]" })}
                >
                  <Film className="mr-2 h-4 w-4" />
                  Start creating
                </Link>

                {skill.accessLevel === "premium" ? (
                  <Link
                    href="/pricing"
                    className="inline-flex h-10 w-full items-center justify-center rounded-[10px] bg-pro px-4 text-xs font-semibold text-zinc-950 transition hover:opacity-90"
                  >
                    <Crown className="mr-1.5 h-3.5 w-3.5" />
                    Unlock with Premium ({SITE_CONFIG.pricing.proMonthlyLabel}/mo)
                  </Link>
                ) : null}

                <div className="space-y-2.5 border-t border-border pt-4 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Format</span>
                    <span className="font-medium text-foreground">{skill.aspectRatio} ({skill.format === "short_form" ? "Shorts" : "Long-form"})</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Durations</span>
                    <span className="font-medium text-foreground">{skill.supportedDurations.join(", ")}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Providers</span>
                    <span className="text-right font-medium text-foreground">{skill.recommendedProviders.join(", ")}</span>
                  </div>
                </div>

                <div className="space-y-1.5 rounded-xl border border-border bg-surface-raised p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <KeyRound className="h-3.5 w-3.5 text-primary" />
                    External cost disclosure
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{skill.externalCostNote}</p>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-success/25 bg-success/10 p-3 text-[11px] text-success">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>Your API keys stay encrypted server-side and are decrypted only inside authorized workers.</span>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>

        {related.length > 0 ? (
          <section className="mt-16 border-t border-border pt-10">
            <h2 className="font-display mb-6 text-xl font-bold text-foreground">
              More {skill.format === "short_form" ? "short-form" : "long-form"} skills
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((s) => (
                <LaunchSkillCard key={s.slug} skill={s} />
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
