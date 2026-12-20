import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { SITE_CONFIG } from "@/lib/site-config";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secretKey || !webhookSecret) {
    return NextResponse.json(
      { error: { code: "STRIPE_NOT_CONFIGURED", message: "Stripe webhook secrets not configured." } },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: { code: "MISSING_SIGNATURE", message: "Missing Stripe signature." } },
      { status: 400 },
    );
  }

  const rawBody = await request.text();
  const stripe = new Stripe(secretKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_SIGNATURE", message: "Webhook signature verification failed." } },
      { status: 400 },
    );
  }

  const admin = createServiceRoleSupabaseClient();

  // Idempotency check
  const { data: existing } = await admin
    .from("webhook_events")
    .select("id")
    .eq("event_id", event.id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  await admin.from("webhook_events").insert({
    provider: "stripe",
    event_id: event.id,
    event_type: event.type,
    payload: { objectType: event.data.object.object },
  });

  const graceMs = SITE_CONFIG.pricing.gracePeriodDays * 24 * 60 * 60 * 1000;

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    if (session.mode === "payment" && userId && session.metadata?.itemSlug) {
      await admin.from("purchases").upsert(
        {
          user_id: userId,
          stripe_session_id: session.id,
          stripe_payment_intent_id:
            typeof session.payment_intent === "string" ? session.payment_intent : null,
          item_type: session.metadata.itemType === "skill" ? "skill" : "pack",
          item_slug: session.metadata.itemSlug,
          amount_cents: session.amount_total ?? 0,
          currency: session.currency ?? "usd",
          status: "completed",
        },
        { onConflict: "stripe_session_id" },
      );
    }
  }

  if (
    event.type === "customer.subscription.created" ||
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const sub = event.data.object as Stripe.Subscription;
    const userId = sub.metadata?.userId;
    if (userId) {
      const status =
        event.type === "customer.subscription.deleted" ? "canceled" : sub.status;
      const plan =
        sub.metadata?.plan === "pro_yearly" ? "pro_yearly" : "pro_monthly";
      const graceEnds =
        status === "past_due" ? new Date(Date.now() + graceMs).toISOString() : null;

      await admin.from("subscriptions").upsert(
        {
          user_id: userId,
          stripe_customer_id: typeof sub.customer === "string" ? sub.customer : null,
          stripe_subscription_id: sub.id,
          plan,
          status: ["incomplete", "trialing", "active", "past_due", "canceled", "unpaid"].includes(status)
            ? status
            : "active",
          grace_period_ends_at: graceEnds,
          current_period_start: new Date(sub.current_period_start * 1000).toISOString(),
          current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
          cancel_at_period_end: sub.cancel_at_period_end,
        },
        { onConflict: "stripe_subscription_id" },
      );
    }
  }

  if (event.type === "invoice.payment_failed") {
    const invoice = event.data.object as Stripe.Invoice;
    const subId =
      typeof invoice.subscription === "string" ? invoice.subscription : null;
    if (subId) {
      await admin
        .from("subscriptions")
        .update({
          status: "past_due",
          grace_period_ends_at: new Date(Date.now() + graceMs).toISOString(),
        })
        .eq("stripe_subscription_id", subId);
    }
  }

  return NextResponse.json({ received: true });
}
