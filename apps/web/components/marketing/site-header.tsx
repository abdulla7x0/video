"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crown, Menu, Moon, Search, Sun, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { useTheme } from "@/components/theme-provider";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/skills", label: "Explore Skills" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/dashboard", label: "Dashboard" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);

  const openPalette = () => {
    window.dispatchEvent(new Event("skillreel:open-palette"));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-content items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <BrandLogo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-surface-raised text-foreground"
                      : "text-muted-foreground hover:bg-surface-raised/60 hover:text-foreground",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={openPalette}
            className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-border bg-surface px-2.5 text-xs text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
            aria-label="Search skills (Cmd+K)"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Search skills</span>
            <kbd className="rounded bg-surface-raised px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark/light theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-border bg-surface text-muted-foreground transition hover:text-foreground"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link href="/connections" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Connections
          </Link>

          <Link href="/create" className={buttonVariants({ variant: "accent", size: "sm", className: "active:scale-[0.98]" })}>
            <Crown className="mr-1.5 h-3.5 w-3.5 text-pro" />
            Start creating
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={openPalette}
            aria-label="Open search"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-border bg-surface text-foreground"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark/light theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-border bg-surface text-foreground"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-border bg-surface text-foreground"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-border bg-background px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile menu">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-surface-raised hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/connections"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-surface-raised hover:text-foreground"
            >
              AI Connections
            </Link>
            <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
              <Link href="/create" onClick={() => setOpen(false)} className={buttonVariants({ variant: "accent" })}>
                Start creating
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
