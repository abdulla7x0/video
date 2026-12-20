import Link from "next/link";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SITE_CONFIG } from "@/lib/site-config";
import { buttonVariants } from "@/components/ui/button";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">About {SITE_CONFIG.name}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {SITE_CONFIG.name} was built on a simple observation: AI coding agents like Claude Code, Antigravity, Cursor, and Codex are already extraordinary builders—what they lack is structured filmmaking craft.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Instead of locking creators into another expensive credit-based video generator, we package repeatable Video Style Skills that run on your own computer, alongside a Script Studio powered directly by your own API key. You own your workflow, your keys, and your output files.
        </p>
        <div className="pt-2 flex gap-3">
          <Link href="/library" className={buttonVariants({ variant: "accent" })}>Explore Skills</Link>
          <Link href="/studio" className={buttonVariants({ variant: "outline" })}>Open Script Studio</Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
