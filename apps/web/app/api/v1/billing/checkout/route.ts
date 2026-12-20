import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCreditPackById } from "@ai-video-studio/billing";
import { DATABASE_TABLES, type PlanRow } from "@ai-video-studio/database";
import { createStripePaymentProvider, isStripeConfigured } from "@/lib/billing/stripe";
import { getServerEnv } from "@/lib/env";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";

const checkoutSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("credit_pack"), packId: z.string().min(1) }).strict(),
  z.object({ kind: z.literal("subscription"), planId: z.string().uuid() }).strict(),
]);

/**
 * Creates a checkout session using ONLY server-authoritative prices and credit grants.
 * Never trusts price or credit amounts submitted by the browser.
 */
export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  if (!isStripeConfigured()) {
    return NextResponse.json(
      {
        error: {
          code: "STRIPE_NOT_CONFIGURED",
          message: "STRIPE_SECRET_KEY is not configured on the server.",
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
      { error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } },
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

  const appUrl = getServerEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const provider = createStripePaymentProvider();

  if (parsed.data.kind === "credit_pack") {
    const pack = getCreditPackById(parsed.data.packId);
    if (!pack) {
      return NextResponse.json(
        { error: { code: "PACK_NOT_FOUND", message: "Selected credit pack not found." } },
        { status: 404 },
      );
    }

    const session = await provider.createCheckoutSession({
      mode: "payment",
      userId: auth.user.id,
      userEmail: auth.user.email,
      priceCentsUsd: pack.priceCentsUsd,
      itemName: pack.label,
      successUrl: `${appUrl}/dashboard/billing?checkout=success`,
      cancelUrl: `${appUrl}/dashboard/billing?checkout=cancelled`,
      metadata: {
        user_id: auth.user.id,
        pack_id: pack.packId,
        credits: String(pack.credits),
        description: `Purchased ${pack.label}`,
      },
    });

    return NextResponse.json({ checkout_url: session.url, session_id: session.sessionId }, { status: 200 });
  }

  const { data: plan } = await auth.supabase
    .from(DATABASE_TABLES.plans)
    .select("*")
    .eq("id", parsed.data.planId)
    .eq("is_active", true)
    .maybeSingle<PlanRow>();

  if (!plan || plan.monthly_price_cents <= 0) {
    return NextResponse.json(
      { error: { code: "PLAN_NOT_PURCHASABLE", message: "Selected plan is not available for checkout." } },
      { status: 400 },
    );
  }

  const session = await provider.createCheckoutSession({
    mode: "subscription",
    userId: auth.user.id,
    userEmail: auth.user.email,
    priceCentsUsd: plan.monthly_price_cents,
    itemName: `${plan.name} Plan`,
    successUrl: `${appUrl}/dashboard/billing?checkout=success`,
    cancelUrl: `${appUrl}/dashboard/billing?checkout=cancelled`,
    metadata: {
      user_id: auth.user.id,
      plan_id: plan.id,
      credits: String(plan.monthly_credits),
      description: `${plan.name} monthly credit allocation`,
    },
  });

  return NextResponse.json({ checkout_url: session.url, session_id: session.sessionId }, { status: 200 });
}
