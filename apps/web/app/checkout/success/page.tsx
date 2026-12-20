import Link from "next/link";
import { CheckCircle2, Download, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { buttonVariants } from "@/components/ui/button";

export default function CheckoutSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-success/30 bg-success/10 text-success">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="font-display text-3xl font-bold text-foreground">You&apos;re unlocked!</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Thank you for upgrading. Every Pro video style skill, future update, and unlimited script storage is now active on your account.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/library" className={buttonVariants({ variant: "accent", size: "lg" })}>
            <Download className="mr-2 h-4 w-4" />
            Download your skills
          </Link>
          <Link href="/studio" className={buttonVariants({ variant: "outline", size: "lg" })}>
            <Sparkles className="mr-2 h-4 w-4" />
            Open Script Studio
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
