import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { SITE_CONFIG } from "@/lib/site-config";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface/40">
      <div className="mx-auto max-w-content px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <BrandLogo />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {SITE_CONFIG.description}
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-foreground">
              Product
            </h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li><Link href="/skills" className="hover:text-foreground">Explore Skills</Link></li>
              <li><Link href="/skills?format=short_form" className="hover:text-foreground">Short-form (9:16)</Link></li>
              <li><Link href="/skills?format=long_form" className="hover:text-foreground">Long-form (16:9)</Link></li>
              <li><Link href="/how-it-works" className="hover:text-foreground">How it works</Link></li>
              <li><Link href="/pricing" className="hover:text-foreground">Pricing &amp; Credits</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-foreground">
              Studio
            </h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li><Link href="/dashboard" className="hover:text-foreground">Dashboard</Link></li>
              <li><Link href="/dashboard/create" className="hover:text-foreground">Create Video</Link></li>
              <li><Link href="/dashboard/projects" className="hover:text-foreground">Projects</Link></li>
              <li><Link href="/dashboard/api-keys" className="hover:text-foreground">AI Connections</Link></li>
              <li><Link href="/dashboard/billing" className="hover:text-foreground">Credits &amp; Billing</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-foreground">
              Legal &amp; Ops
            </h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms of Service</Link></li>
              <li><Link href="/refund" className="hover:text-foreground">Refund Policy</Link></li>
              <li><Link href="/faq" className="hover:text-foreground">FAQ</Link></li>
              <li><Link href="/admin" className="hover:text-foreground">Admin Panel</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} {SITE_CONFIG.name}. All rights reserved.</p>
          <p>Two separate billing flows: Platform subscription/credits vs. your connected AI provider accounts.</p>
        </div>
      </div>
    </footer>
  );
}
