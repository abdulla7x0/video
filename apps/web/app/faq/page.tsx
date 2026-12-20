import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SITE_CONFIG } from "@/lib/site-config";

const FAQS = [
  {
    q: "Do you generate or render videos on your servers?",
    a: "No. Your AI agent (Claude Code, Antigravity, Cursor, Codex, etc.) builds and renders videos locally on your computer using the skill package you download.",
  },
  {
    q: "Where is my API key stored when I use Script Studio?",
    a: "By default, ONLY inside your browser encrypted with a non-extractable Web Crypto AES-256-GCM key held in IndexedDB. Requests go straight from your browser to your provider. Optional cross-device encrypted sync is OFF by default.",
  },
  {
    q: "Why is Pro only $5/month?",
    a: "Because you bring your own API key and run video workflows locally, we don't carry GPU rendering or token costs. $5/month simply funds the curated skill library and continuous updates.",
  },
  {
    q: "Do I need a paid API key to try Script Studio?",
    a: "No—Google Gemini offers a generous free tier without a credit card, and you can also connect local Ollama or LM Studio for free.",
  },
  {
    q: "What is your refund policy?",
    a: `We offer a full ${SITE_CONFIG.pricing.refundWindowDays}-day refund on Pro subscriptions and one-time packs. Email ${SITE_CONFIG.supportEmail}.`,
  },
];

export default function FaqPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Frequently Asked Questions</h1>
        <div className="space-y-4">
          {FAQS.map((f) => (
            <div key={f.q} className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-sm font-semibold text-foreground">{f.q}</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{f.a}</p>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
