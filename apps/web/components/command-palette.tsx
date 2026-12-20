"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, FileText, KeyRound, Search, Sparkles } from "lucide-react";
import { ALL_SKILLS } from "@/lib/skills/catalog";
import { Modal } from "@/components/ui/modal";

const QUICK_PAGES = [
  { href: "/library", label: "Browse Library", desc: "Explore all video style skills", icon: BookOpen },
  { href: "/studio", label: "Script Studio", desc: "Write a script with your own API key", icon: Sparkles },
  { href: "/scripts", label: "My Saved Scripts", desc: "Reopen or export saved scripts", icon: FileText },
  { href: "/settings/ai", label: "Connect AI Key", desc: "Manage your BYOK provider", icon: KeyRound },
  { href: "/install", label: "Install Guides", desc: "Claude Code, Antigravity, Cursor, Codex", icon: BookOpen },
  { href: "/pricing", label: "Pricing & Pro", desc: "Free vs Pro $5/month", icon: ArrowRight },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    const onCustomOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("skillreel:open-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("skillreel:open-palette", onCustomOpen);
    };
  }, []);

  const matchedSkills = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = term
      ? ALL_SKILLS.filter((s) =>
          `${s.name} ${s.tagline} ${s.tags.join(" ")} ${s.categoryName}`.toLowerCase().includes(term),
        )
      : ALL_SKILLS.slice(0, 5);
    return list.slice(0, 6);
  }, [q]);

  const matchedPages = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return QUICK_PAGES;
    return QUICK_PAGES.filter((p) => `${p.label} ${p.desc}`.toLowerCase().includes(term));
  }, [q]);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Search & Jump"
      description="Find a video style skill, jump to a page, or open Script Studio."
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search stickman, documentary, captions, studio..."
            className="h-11 w-full rounded-[10px] border border-border bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="space-y-3">
          {matchedSkills.length > 0 ? (
            <div>
              <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Video Style Skills
              </p>
              <div className="space-y-0.5">
                {matchedSkills.map((s) => (
                  <button
                    key={s.slug}
                    type="button"
                    onClick={() => go(`/skills/${s.slug}`)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-surface-raised"
                  >
                    <div>
                      <div className="font-medium text-foreground">{s.name}</div>
                      <div className="text-[11px] text-muted-foreground line-clamp-1">{s.tagline}</div>
                    </div>
                    <span className={`ml-3 text-[10px] font-semibold ${s.isPremium ? "text-pro" : "text-success"}`}>
                      {s.isPremium ? "Pro" : "Free"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {matchedPages.length > 0 ? (
            <div>
              <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Pages
              </p>
              <div className="space-y-0.5">
                {matchedPages.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.href}
                      type="button"
                      onClick={() => go(p.href)}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-surface-raised"
                    >
                      <Icon className="h-4 w-4 text-primary" />
                      <div>
                        <div className="font-medium text-foreground">{p.label}</div>
                        <div className="text-[11px] text-muted-foreground">{p.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
