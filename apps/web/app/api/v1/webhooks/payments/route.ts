import { NextResponse, type NextRequest } from "next/server";
import { buildPaymentCreditIdempotencyKey } from "@ai-video-studio/billing";
import { DATABASE_TABLES } from "@ai-video-studio/database";
import { createStripePaymentProvider, isStripeConfigured } from "@/lib/billing/stripe";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";

/**
 * Cryptographically verified, idempotent payment webhook handler.
 * Allocates credits exclusively via atomic service_role grant_credits RPC.
 */
export async function POST(request: NextRequest) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: { code: "STRIPE_NOT_CONFIGURED", message: "Stripe is not configured." } },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  let normalized;
  try {
    normalized = createStripePaymentProvider().verifyAndParseWebhook(rawBody, signature);
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_SIGNATURE",
          message: err instanceof Error ? err.message : "Payment webhook verification failed.",
        },
      },
      { status: 400 },
    );
  }

  const admin = createServiceRoleSupabaseClient();

  // Deduplicate webhook via unique (provider, event_id)
  const { error: dedupeErr } = await admin.from(DATABASE_TABLES.webhookEvents).insert({
    provider: normalized.provider,
    event_id: normalized.eventId,
    processed_at: new Date().toISOString(),
    payload: normalized.raw,
  });

  if (dedupeErr) {
    return NextResponse.json({ received: true, deduplicated: true }, { status: 200 });
  }

  if (normalized.kind === "checkout_completed" && normalized.userId) {
    if (normalized.subscriptionId) {
      await admin.from(DATABASE_TABLES.subscriptions).upsert(
        {
          user_id: normalized.userId,
          provider: normalized.provider,
          provider_subscription_id: normalized.subscriptionId,
          status: normalized.status ?? "active",
        },
        { onConflict: "provider_subscription_id" },
      );
    }

    if (normalized.creditsToGrant && normalized.creditsToGrant > 0 && normalized.grantType) {
      await admin.rpc("grant_credits", {
        p_user_id: normalized.userId,
        p_amount: normalized.creditsToGrant,
        p_type: normalized.grantType,
        p_description: normalized.description ?? "Payment credit grant",
        p_reference_id: null,
        p_idempotency_key: buildPaymentCreditIdempotencyKey(
          normalized.provider,
          normalized.eventId,
        ),
      });
    }
  } else if (
    (normalized.kind === "subscription_updated" ||
      normalized.kind === "subscription_deleted" ||
      normalized.kind === "invoice_payment_failed") &&
    normalized.subscriptionId
  ) {
    await admin
      .from(DATABASE_TABLES.subscriptions)
      .update({ status: normalized.status ?? "pending" })
      .eq("provider_subscription_id", normalized.subscriptionId);
  }

  return NextResponse.json({ received: true, kind: normalized.kind }, { status: 200 });
}
