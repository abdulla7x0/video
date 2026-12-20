import Link from "next/link";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { IntegrationNotice } from "@/components/ui/integration-notice";
import { SectionHeading } from "@/components/ui/section-heading";

const PLANS = [
  {
    name: "Free",
    price: "$0",
    positioning: "Try the platform",
    features: ["Account & dashboard access", "Explore studio configurations", "Pre-generation cost previews"],
    featured: false,
  },
  {
    name: "Starter",
    price: "$19",
    positioning: "Casual creators",
    features: ["Monthly credit allocation", "15s–60s video workflows", "720p export support", "Reference uploads"],
    featured: false,
  },
  {
    name: "Creator",
    price: "$49",
    positioning: "Regular creators",
    features: ["Higher monthly credit allowance", "720p & 1080p options", "Multi-scene storyboard retries", "Additional credit pack top-ups"],
    featured: true,
  },
  {
    name: "Pro",
    price: "$99",
    positioning: "Heavy creators",
    features: ["Large monthly credit allowance", "Priority orchestration queue", "Full generation history", "Custom support channel"],
    featured: false,
  },
  {
    name: "Enterprise",
    price: "Custom",
    positioning: "Agencies and teams",
    features: ["Tailored credit commitments", "Dedicated provider routing", "Team workspace roadmap", "Invoice billing"],
    featured: false,
  },
] as const;

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-16 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Proposed Commercial Plans"
        title="Subscription + credits built around real production costs"
        description="AI video generation has substantial variable cost per second. Credits are reserved server-side before generation and refunded automatically after permanent failures."
      />

      <IntegrationNotice
        title="Proposed pricing — checkout not active"
        description="Final credit allowances will be calibrated against live provider rates, payment fees, and target gross margin. Payment adapter connects in Phase 9."
        phase="Phase 9"
      />

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-5">
        {PLANS.map((plan) => (
          <Card
            key={plan.name}
            className={
              plan.featured
                ? "flex flex-col border-primary/50 bg-gradient-to-b from-primary/15 to-surface"
                : "flex flex-col"
            }
          >
            <CardContent className="flex flex-1 flex-col gap-4 p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-foreground">{plan.name}</h3>
                  {plan.featured ? <Badge>Popular</Badge> : null}
                </div>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                  {plan.price}
                  {plan.price.startsWith("$") ? (
                    <span className="ml-1 text-xs font-normal text-muted-foreground">/mo</span>
                  ) : null}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{plan.positioning}</p>
              </div>
              <ul className="space-y-2 text-xs text-muted-foreground">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className={buttonVariants({
                  variant: plan.featured ? "accent" : "secondary",
                  size: "sm",
                  className: "mt-auto w-full",
                })}
              >
                {plan.name === "Enterprise" ? "Request info" : "Plan preview"}
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-surface/70">
        <CardContent className="space-y-2 p-6 text-sm text-muted-foreground">
          <h3 className="text-base font-semibold text-foreground">Credit calculation formula</h3>
          <p className="font-mono text-xs text-sky-200">
            required_credits = ceil((estimated_total_production_cost / cost_per_credit) * margin_factor)
          </p>
          <p className="text-xs leading-relaxed">
            Estimates account for scene count, duration, selected model pricing, resolution, audio,
            expected retries, FFmpeg rendering, and storage.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
