import Stripe from "stripe";
import type {
  CreateCheckoutInput,
  CreatePortalInput,
  NormalizedPaymentEvent,
  PaymentProvider,
} from "@ai-video-studio/billing";
import { getServerEnv } from "@/lib/env";

export class StripePaymentProvider implements PaymentProvider {
  readonly providerId = "stripe";
  private readonly stripe: Stripe;
  private readonly webhookSecret: string | undefined;

  constructor(config: { secretKey: string; webhookSecret?: string }) {
    if (!config.secretKey || !config.secretKey.trim()) {
      throw new Error("STRIPE_SECRET_KEY is required to initialize StripePaymentProvider.");
    }
    this.stripe = new Stripe(config.secretKey.trim());
    this.webhookSecret = config.webhookSecret?.trim();
  }

  async createCheckoutSession(
    input: CreateCheckoutInput,
  ): Promise<{ url: string; sessionId: string }> {
    const session = await this.stripe.checkout.sessions.create({
      mode: input.mode,
      customer_email: input.userEmail,
      client_reference_id: input.userId,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: input.metadata,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: input.currency ?? "usd",
            unit_amount: input.priceCentsUsd,
            product_data: { name: input.itemName },
            ...(input.mode === "subscription" ? { recurring: { interval: "month" } } : {}),
          },
        },
      ],
    });

    if (!session.url) {
      throw new Error("Stripe Checkout Session did not return a redirect URL.");
    }

    return { url: session.url, sessionId: session.id };
  }

  async createBillingPortalSession(input: CreatePortalInput): Promise<{ url: string }> {
    const session = await this.stripe.billingPortal.sessions.create({
      customer: input.customerId,
      return_url: input.returnUrl,
    });
    return { url: session.url };
  }

  verifyAndParseWebhook(rawBody: string, signatureHeader: string | null): NormalizedPaymentEvent {
    if (!this.webhookSecret) {
      throw new Error("STRIPE_WEBHOOK_SECRET is required to verify Stripe webhooks.");
    }
    if (!signatureHeader) {
      throw new Error("Missing Stripe-Signature header.");
    }

    const event = this.stripe.webhooks.constructEvent(rawBody, signatureHeader, this.webhookSecret);

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const creditsRaw = session.metadata?.credits ? Number(session.metadata.credits) : 0;
        const grantType =
          session.mode === "subscription" ? "subscription_grant" : "credit_purchase";
        return {
          provider: this.providerId,
          eventId: event.id,
          kind: "checkout_completed",
          userId: session.metadata?.user_id ?? session.client_reference_id ?? undefined,
          subscriptionId:
            typeof session.subscription === "string" ? session.subscription : undefined,
          status: session.payment_status === "paid" ? "active" : "pending",
          creditsToGrant: creditsRaw > 0 ? Math.floor(creditsRaw) : undefined,
          grantType,
          description:
            session.metadata?.description ??
            (grantType === "subscription_grant"
              ? "Monthly subscription credit allocation"
              : "Credit pack purchase"),
          raw: event,
        };
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const mappedStatus =
          event.type === "customer.subscription.deleted"
            ? "canceled"
            : sub.status === "active" ||
                sub.status === "trialing" ||
                sub.status === "past_due" ||
                sub.status === "unpaid" ||
                sub.status === "canceled"
              ? sub.status
              : "pending";
        return {
          provider: this.providerId,
          eventId: event.id,
          kind:
            event.type === "customer.subscription.deleted"
              ? "subscription_deleted"
              : "subscription_updated",
          subscriptionId: sub.id,
          status: mappedStatus,
          raw: event,
        };
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        return {
          provider: this.providerId,
          eventId: event.id,
          kind: "invoice_payment_failed",
          subscriptionId:
            typeof invoice.subscription === "string" ? invoice.subscription : undefined,
          status: "past_due",
          raw: event,
        };
      }
      case "charge.refunded": {
        return {
          provider: this.providerId,
          eventId: event.id,
          kind: "charge_refunded",
          raw: event,
        };
      }
      default:
        return {
          provider: this.providerId,
          eventId: event.id,
          kind: "ignored",
          raw: event,
        };
    }
  }
}

export function isStripeConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.STRIPE_SECRET_KEY);
}

export function createStripePaymentProvider(): StripePaymentProvider {
  const env = getServerEnv();
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured.");
  }
  return new StripePaymentProvider({
    secretKey: env.STRIPE_SECRET_KEY,
    webhookSecret: env.STRIPE_WEBHOOK_SECRET,
  });
}
