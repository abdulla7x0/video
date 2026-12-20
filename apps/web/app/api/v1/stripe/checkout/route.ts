import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { SITE_CONFIG } from "@/lib/site-config";
import { getPackBySlug } from "@/lib/skills/catalog";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

const checkoutSchema = z.object({
  mode: z.enum(["pro_monthly", "pro_yearly", "pack", "portal"]),
  packSlug: z.string().trim().optional(),
});

function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  return new Stripe(key);
}

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const stripe = getStripeClient();
  if (!stripe) {
    return NextResponse.json(
      {
        error: {
          code: "STRIPE_NOT_CONFIGURED",
          message:
            "Stripe billing is not yet configured in this environment. Add STRIPE_SECRET_KEY and price IDs to enable live checkout.",
        },
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Invalid JSON body." } },
      { status: 400 },
    );
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid checkout request." } },
      { status: 400 },
    );
  }

  const appUrl = SITE_CONFIG.url;

  if (parsed.data.mode === "portal") {
    const { data: sub } = await auth.supabase
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("user_id", auth.user.id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub?.stripe_customer_id) {
      return NextResponse.json(
        { error: { code: "NO_CUSTOMER", message: "No active billing profile found yet." } },
        { status: 404 },
      );
    }

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      return_url: `${appUrl}/dashboard`,
    });

    return NextResponse.json({ url: portalSession.url });
  }

  if (parsed.data.mode === "pack") {
    const pack = getPackBySlug(parsed.data.packSlug ?? "");
    if (!pack) {
      return NextResponse.json(
        { error: { code: "PACK_NOT_FOUND", message: "Selected pack does not exist." } },
        { status: 404 },
      );
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: auth.user.email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            unit_amount: pack.priceCents,
            product_data: {
              name: pack.name,
              description: pack.tagline,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        userId: auth.user.id,
        itemType: "pack",
        itemSlug: pack.slug,
      },
      success_url: `${appUrl}/checkout/success?item=${pack.slug}`,
      cancel_url: `${appUrl}/pricing?checkout=canceled`,
    });

    return NextResponse.json({ url: session.url });
  }

  const isYearly = parsed.data.mode === "pro_yearly";
  const envPriceId = isYearly
    ? process.env.STRIPE_PRICE_PRO_YEARLY?.trim()
    : process.env.STRIPE_PRICE_PRO_MONTHLY?.trim();

  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = envPriceId
    ? { price: envPriceId, quantity: 1 }
    : {
        price_data: {
          currency: "usd",
          unit_amount: isYearly
            ? SITE_CONFIG.pricing.proYearlyCents
            : SITE_CONFIG.pricing.proMonthlyCents,
          recurring: { interval: isYearly ? "year" : "month" },
          product_data: {
            name: `${SITE_CONFIG.name} Pro (${isYearly ? "Yearly" : "Monthly"})`,
            description: "Full Video Style Skill library, updates, unlimited saved scripts.",
          },
        },
        quantity: 1,
      };

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer_email: auth.user.email,
    line_items: [lineItem],
    metadata: {
      userId: auth.user.id,
      plan: parsed.data.mode,
    },
    subscription_data: {
      metadata: {
        userId: auth.user.id,
        plan: parsed.data.mode,
      },
    },
    success_url: `${appUrl}/checkout/success`,
    cancel_url: `${appUrl}/pricing?checkout=canceled`,
  });

  return NextResponse.json({ url: session.url });
}
