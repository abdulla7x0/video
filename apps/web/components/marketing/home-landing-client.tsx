"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Cpu,
  Crown,
  Film,
  KeyRound,
  Layers,
  Mic,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { LaunchSkillCard, LaunchSkillPreview } from "@/components/skills/launch-skill-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SITE_CONFIG } from "@/lib/site-config";
import { LAUNCH_SKILLS } from "@/lib/skills/launch-catalog";

export function HomeLandingClient() {
  const [formatTab, setFormatTab] = useState<"all" | "short_form" | "long_form">("all");
  const visibleSkills = LAUNCH_SKILLS.filter((s) =>
    formatTab === "all" ? true : s.format === formatTab,
  ).slice(0, 6);

  const heroSkill = LAUNCH_SKILLS[4]!;

  return (
    <div className="relative overflow-x-clip">
      {/* 1. HERO */}
      <section className="relative border-b border-border">
        <div className="hero-glow pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-content px-4 pb-16 pt-14 sm:px-6 lg:pb-24 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              className="space-y-6 lg:col-span-6"
            >
              <Badge className="border-primary/30 bg-primary/10 text-primary">
                Short-form (9:16) &amp; Long-form (16:9) · Hosted Pipeline
              </Badge>
              <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.06]">
                Create videos with AI-powered skills.
              </h1>
              <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                Choose a skill. Enter your idea. Connect your AI provider accounts, and generate a finished, professionally structured MP4 right inside the platform.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/skills"
                  className={buttonVariants({ variant: "accent", size: "lg", className: "active:scale-[0.98]" })}
                >
                  Explore skills
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
                <Link
                  href="/create"
                  className={buttonVariants({ variant: "outline", size: "lg", className: "active:scale-[0.98]" })}
                >
                  <Film className="mr-2 h-4 w-4" />
                  Start creating
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-success" />
                  4 free starter skills
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-success" />
                  No video editing skills required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-success" />
                  Separate user-paid API billing
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="lg:col-span-6"
            >
              <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-black/25">
                <LaunchSkillPreview skill={heroSkill} className="h-64 w-full sm:h-72" />
                <div className="space-y-3 border-t border-border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-foreground">{heroSkill.title}</div>
                      <div className="text-xs text-muted-foreground">
                        &ldquo;{heroSkill.examplePrompt}&rdquo;
                      </div>
                    </div>
                    <Badge variant="pro">16:9 · 5–20m</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] text-muted-foreground">
                    <div className="rounded-lg border border-border bg-surface-raised px-2.5 py-1.5 text-center">
                      fal.ai visuals
                    </div>
                    <div className="rounded-lg border border-border bg-surface-raised px-2.5 py-1.5 text-center">
                      ElevenLabs / Google TTS
                    </div>
                    <div className="rounded-lg border border-border bg-surface-raised px-2.5 py-1.5 text-center">
                      FFmpeg MP4
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. HOW IT WORKS */}
      <section className="mx-auto max-w-content px-4 py-20 sm:px-6">
        <div className="mb-10 max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">How it works</p>
          <h2 className="font-display mt-2 text-3xl font-bold text-foreground">
            From plain idea to finished MP4.
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-4">
          {[
            { n: "01", icon: Layers, title: "Pick a skill", desc: "Choose a short-form (9:16) or long-form (16:9) production recipe." },
            { n: "02", icon: KeyRound, title: "Connect providers", desc: "Add your encrypted fal.ai and ElevenLabs / Google TTS API keys." },
            { n: "03", icon: Cpu, title: "Generate & review", desc: "Our orchestrator plans scenes, generates media, and mixes narration, music & SFX." },
            { n: "04", icon: Film, title: "Edit scenes & export", desc: "Regenerate any single scene, adjust audio/captions, and export your MP4." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.n} className="bg-surface">
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-display text-xl font-bold text-border">{item.n}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3. LAUNCH SKILLS */}
      <section className="border-y border-border bg-surface/40">
        <div className="mx-auto max-w-content px-4 py-20 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Launch catalog · 4 Free + 6 Premium
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold text-foreground">
                Skills for Shorts and long-form videos
              </h2>
            </div>
            <div className="flex gap-1.5 rounded-[10px] border border-border bg-background p-1">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "short_form", label: "Shorts (9:16)" },
                  { id: "long_form", label: "Long-form (16:9)" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFormatTab(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    formatTab === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleSkills.map((skill) => (
              <LaunchSkillCard key={skill.slug} skill={skill} />
            ))}
          </div>

          <div className="mt-8 text-center">
            <Link href="/skills" className={buttonVariants({ variant: "outline" })}>
              View all 10 launch skills
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. TWO SEPARATE PAYMENT FLOWS */}
      <section className="mx-auto max-w-content px-4 py-20 sm:px-6">
        <div className="mb-10 text-center">
          <Badge className="mb-3 border-success/30 bg-success/10 text-success">
            <ShieldCheck className="mr-1 h-3.5 w-3.5" />
            Transparent billing
          </Badge>
          <h2 className="font-display text-3xl font-bold text-foreground">
            Two separate, crystal-clear cost flows
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">
            Platform credits and AI provider usage are never mixed together. Before every generation, you see estimated platform credits and external provider charges separately.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-pro/35 bg-surface">
            <CardContent className="space-y-3 p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-pro">
                <Crown className="h-4 w-4" />
                Flow A — Our Platform
              </div>
              <p className="text-sm font-medium text-foreground">
                {SITE_CONFIG.pricing.proMonthlyLabel}/month Premium + Platform Credits
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Covers access to published premium skills, workflow orchestration, FFmpeg worker rendering time, and Cloudflare R2 storage/downloads. Allowances will be finalized after benchmarking real infrastructure cost.
              </p>
            </CardContent>
          </Card>

          <Card className="border-primary/35 bg-surface">
            <CardContent className="space-y-3 p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <Wallet className="h-4 w-4" />
                Flow B — Your AI Providers
              </div>
              <p className="text-sm font-medium text-foreground">
                Direct API billing on your own accounts
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Connect your fal.ai, ElevenLabs, or Google Cloud TTS API keys under Settings → AI Connections. Keys are encrypted server-side and decrypted only inside authorized workers.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 5. PROVIDERS */}
      <section className="border-y border-border bg-surface/35">
        <div className="mx-auto max-w-content px-4 py-12 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Modular provider &amp; worker architecture
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {SITE_CONFIG.launchProviders.map((p) => (
              <div
                key={p.id}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground"
              >
                <Mic className="h-3.5 w-3.5 text-primary" />
                <span>{p.label}</span>
                <span className="text-muted-foreground">· {p.role}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. PRICING STRIP */}
      <section className="relative mx-auto max-w-content px-4 py-20 sm:px-6">
        <div className="cta-glow pointer-events-none absolute inset-0" />
        <div className="relative rounded-3xl border border-pro/35 bg-surface p-8 text-center sm:p-12">
          <Badge variant="pro" className="mb-4">
            <Crown className="h-3 w-3" /> Free vs Premium ({SITE_CONFIG.pricing.proMonthlyLabel}/mo target)
          </Badge>
          <h2 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
            Start with 4 free skills. Upgrade when ready.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            We do not advertise unlimited video generation. Paid subscriptions open only after end-to-end real short-form and long-form tests pass.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href="/pricing" className={buttonVariants({ variant: "accent", size: "lg" })}>
              Compare Free &amp; Premium
            </Link>
            <Link href="/how-it-works" className={buttonVariants({ variant: "outline", size: "lg" })}>
              See the 10-stage pipeline
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
