"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Boxes,
  Clapperboard,
  Cpu,
  CreditCard,
  FileText,
  FolderKanban,
  HardDrive,
  LifeBuoy,
  Menu,
  ShieldAlert,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Badge } from "@/components/ui/badge";
import { IntegrationNotice } from "@/components/ui/integration-notice";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: Activity },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/providers", label: "AI providers", icon: Cpu },
  { href: "/admin/studios", label: "Studios", icon: Clapperboard },
  { href: "/admin/models", label: "Models", icon: Boxes },
  { href: "/admin/billing", label: "Credits & billing", icon: CreditCard },
  { href: "/admin/jobs", label: "Generation jobs", icon: Activity },
  { href: "/admin/storage", label: "Storage", icon: HardDrive },
  { href: "/admin/support", label: "Support", icon: LifeBuoy },
  { href: "/admin/moderation", label: "Moderation", icon: ShieldAlert },
  { href: "/admin/settings", label: "System settings", icon: SlidersHorizontal },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/audit-logs", label: "Audit logs", icon: FileText },
] as const;

function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col gap-5 p-4">
      <BrandLogo href="/" subtitle="Admin Control" />

      <nav className="flex flex-1 flex-col gap-0.5" aria-label="Admin navigation">
        {ADMIN_NAV.map((item) => {
          const active =
            item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition-colors",
                active
                  ? "bg-secondary/15 font-medium text-foreground ring-1 ring-secondary/30"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
              )}
            >
              <Icon
                className={cn("h-4 w-4", active ? "text-secondary" : "text-muted-foreground")}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border pt-3 text-xs">
        <Link href="/dashboard" onClick={onNavigate} className="text-muted-foreground hover:text-foreground">
          ← Back to creator dashboard
        </Link>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface/60 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <AdminSidebar />
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] overflow-y-auto border-r border-border bg-surface">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground"
              aria-label="Close admin sidebar"
            >
              <X className="h-4 w-4" />
            </button>
            <AdminSidebar onNavigate={() => setMobileOpen(false)} />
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
              aria-label="Open admin sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Badge variant="secondary">Admin Layout Preview</Badge>
          </div>
          <span className="text-xs text-muted-foreground">
            Server-side RBAC required before production
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <IntegrationNotice
            title="Admin access & live controls pending"
            description="These screens define the complete admin layout. Server-side role verification, audit logging, and live mutations are implemented in Phases 3 and 10."
            phase="Phase 10"
          />
          {children}
        </main>
      </div>
    </div>
  );
}
