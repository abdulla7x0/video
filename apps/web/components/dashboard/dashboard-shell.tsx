"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CreditCard,
  Film,
  FolderKanban,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  LayoutTemplate,
  Library,
  LogOut,
  Menu,
  Settings,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const DASHBOARD_NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/create", label: "Create video", icon: Sparkles },
  { href: "/dashboard/projects", label: "My projects", icon: FolderKanban },
  { href: "/dashboard/videos", label: "My videos", icon: Film },
  { href: "/dashboard/references", label: "Reference library", icon: Library },
  { href: "/dashboard/templates", label: "Templates", icon: LayoutTemplate },
  { href: "/dashboard/api-keys", label: "API keys", icon: KeyRound },
  { href: "/dashboard/billing", label: "Credits & billing", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
  { href: "/dashboard/support", label: "Help & support", icon: HelpCircle },
] as const;

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <BrandLogo href="/" subtitle="Creator Studio" />

      <nav className="flex flex-1 flex-col gap-1" aria-label="Creator dashboard navigation">
        {DASHBOARD_NAV.map((item) => {
          const active =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-primary/15 font-medium text-foreground ring-1 ring-primary/30"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
              )}
            >
              <Icon className={cn("h-4 w-4", active ? "text-primary" : "text-muted-foreground")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 rounded-xl border border-border bg-background/60 p-3.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Credit wallet</span>
          <Badge variant="muted">Phase 9</Badge>
        </div>
        <p className="text-xl font-semibold tracking-tight text-foreground">—</p>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Connects to the server-side PostgreSQL credit ledger in Phase 3 &amp; 9.
        </p>
        <Link
          href="/admin"
          onClick={onNavigate}
          className="inline-flex items-center gap-1.5 text-xs text-secondary hover:underline"
        >
          <Shield className="h-3.5 w-3.5" />
          Admin layout
        </Link>
      </div>
    </div>
  );
}

export function DashboardShell({
  children,
  userEmail,
  supabaseConfigured = false,
}: {
  children: ReactNode;
  userEmail?: string | null;
  supabaseConfigured?: boolean;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/v1/auth/signout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface/60 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-border bg-surface">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Badge variant={supabaseConfigured ? "success" : "warning"}>
              {userEmail ? userEmail : supabaseConfigured ? "Supabase Ready" : "Supabase Unconfigured"}
            </Badge>
          </div>
          <div className="flex items-center gap-2.5">
            {userEmail ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                <LogOut className="h-3.5 w-3.5" />
                {signingOut ? "Signing out..." : "Sign out"}
              </Button>
            ) : (
              <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                Log in
              </Link>
            )}
            <Link
              href="/dashboard/create"
              className={buttonVariants({ variant: "accent", size: "sm" })}
            >
              <Sparkles className="h-3.5 w-3.5" />
              New video
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
