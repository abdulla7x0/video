import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { ALL_SKILLS, SKILL_CATEGORIES } from "@/lib/skills/catalog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function AdminOverviewPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <h1 className="text-3xl font-bold tracking-tight text-foreground">Admin Panel</h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Server-side RBAC protects every mutation endpoint under <code>/api/v1/admin/*</code>.
            </p>
          </div>
          <Badge variant="outline">RBAC Required</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Seeded Skills</p><p className="mt-1 text-2xl font-bold">{ALL_SKILLS.length}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Categories</p><p className="mt-1 text-2xl font-bold">{SKILL_CATEGORIES.length}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Free Starter Skills</p><p className="mt-1 text-2xl font-bold">{ALL_SKILLS.filter((s) => !s.isPremium).length}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-xs text-muted-foreground">Pro Skills</p><p className="mt-1 text-2xl font-bold">{ALL_SKILLS.filter((s) => s.isPremium).length}</p></CardContent></Card>
        </div>

        <Card>
          <CardContent className="space-y-3 p-6">
            <h2 className="text-base font-semibold text-foreground">Moderation &amp; Platform Controls</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              {[
                { href: "/admin/moderation", title: "Skill Review Queue", desc: "Approve, reject, or quarantine submitted ZIPs." },
                { href: "/admin/users", title: "Users & Roles", desc: "Manage creators, admins, and suspended accounts." },
                { href: "/admin/audit-logs", title: "Audit Logs", desc: "Append-only record of privileged mutations." },
                { href: "/admin/analytics", title: "Downloads & Stats", desc: "Real subscription & download event metrics." },
                { href: "/admin/settings", title: "Categories & Flags", desc: "Manage categories, featured skills & Connect flag." },
                { href: "/library", title: "Public Catalog Preview", desc: "Inspect live marketplace cards and details." },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-xl border border-border bg-surface/50 p-4 transition hover:border-primary/50"
                >
                  <div className="font-semibold text-foreground">{item.title}</div>
                  <p className="mt-1 text-muted-foreground">{item.desc}</p>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
