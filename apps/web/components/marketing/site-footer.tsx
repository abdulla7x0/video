import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background/90">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="space-y-3 md:col-span-1">
          <BrandLogo subtitle="Production SaaS" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Turn an idea or permitted reference video into a scripted, storyboarded, voiced, and
            assembled video — without manual editing tools.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Product</p>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li>
              <Link href="/studios" className="hover:text-foreground">
                Seven Studios
              </Link>
            </li>
            <li>
              <Link href="/how-it-works" className="hover:text-foreground">
                How It Works
              </Link>
            </li>
            <li>
              <Link href="/examples" className="hover:text-foreground">
                Format Examples
              </Link>
            </li>
            <li>
              <Link href="/pricing" className="hover:text-foreground">
                Pricing
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
            Workspace
          </p>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li>
              <Link href="/dashboard" className="hover:text-foreground">
                Creator Dashboard
              </Link>
            </li>
            <li>
              <Link href="/dashboard/create" className="hover:text-foreground">
                Create Video
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-foreground">
                Admin Layout
              </Link>
            </li>
            <li>
              <Link href="/api/v1/health" className="hover:text-foreground">
                API Health
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Legal</p>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li>
              <Link href="/terms" className="hover:text-foreground">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-foreground">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>AI Video Studio · Phase 2 UI &amp; Design System</p>
          <p>Backend generation pipelines connect in Phases 3–9.</p>
        </div>
      </div>
    </footer>
  );
}
