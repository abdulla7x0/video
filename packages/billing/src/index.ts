export type CreditLedgerEntryType =
  | "subscription_grant"
  | "credit_purchase"
  | "generation_reservation"
  | "generation_refund"
  | "admin_adjustment";

export interface CreditCostEstimateInput {
  sceneCount: number;
  durationSeconds: number;
  videoCostPerSecondUsd: number;
  imageCostPerSceneUsd: number;
  audioCostUsd: number;
  renderAndStorageCostUsd: number;
  expectedRetryFactor: number;
  costPerCreditUsd: number;
  marginFactor: number;
}

export interface CreditCostBreakdown {
  videoCostUsd: number;
  imageCostUsd: number;
  audioCostUsd: number;
  renderAndStorageCostUsd: number;
  subtotalWithRetriesUsd: number;
  requiredCredits: number;
}

/**
 * Calculates required credits using the PRD formula:
 * requiredCredits = ceil((estimatedTotalProductionCostUsd / costPerCreditUsd) * marginFactor)
 */
export function calculateRequiredCredits(input: CreditCostEstimateInput): CreditCostBreakdown {
  if (input.durationSeconds <= 0) {
    throw new Error("durationSeconds must be greater than 0");
  }
  if (input.sceneCount <= 0) {
    throw new Error("sceneCount must be greater than 0");
  }
  if (input.costPerCreditUsd <= 0) {
    throw new Error("costPerCreditUsd must be greater than 0");
  }
  if (input.marginFactor < 1) {
    throw new Error("marginFactor must be at least 1");
  }
  if (input.expectedRetryFactor < 1) {
    throw new Error("expectedRetryFactor must be at least 1");
  }

  const videoCostUsd = input.durationSeconds * input.videoCostPerSecondUsd;
  const imageCostUsd = input.sceneCount * input.imageCostPerSceneUsd;
  const rawCostUsd =
    videoCostUsd + imageCostUsd + input.audioCostUsd + input.renderAndStorageCostUsd;
  const subtotalWithRetriesUsd = rawCostUsd * input.expectedRetryFactor;
  const requiredCredits = Math.ceil(
    (subtotalWithRetriesUsd / input.costPerCreditUsd) * input.marginFactor,
  );

  return {
    videoCostUsd,
    imageCostUsd,
    audioCostUsd: input.audioCostUsd,
    renderAndStorageCostUsd: input.renderAndStorageCostUsd,
    subtotalWithRetriesUsd,
    requiredCredits,
  };
}

/**
 * Server-authoritative credit pack catalog.
 * Clients pass only `packId`; price and credit grants are always read server-side.
 */
export interface CreditPackDefinition {
  packId: string;
  label: string;
  credits: number;
  priceCentsUsd: number;
}

export const SERVER_CREDIT_PACKS: readonly CreditPackDefinition[] = [
  { packId: "pack_250", label: "250 Credits", credits: 250, priceCentsUsd: 1500 },
  { packId: "pack_500", label: "500 Credits", credits: 500, priceCentsUsd: 2900 },
  { packId: "pack_1500", label: "1,500 Credits", credits: 1500, priceCentsUsd: 7900 },
] as const;

export function getCreditPackById(packId: string): CreditPackDefinition | undefined {
  return SERVER_CREDIT_PACKS.find((pack) => pack.packId === packId);
}

export function buildPaymentCreditIdempotencyKey(provider: string, eventId: string): string {
  return `payment:${provider}:${eventId}`;
}

export interface CreateCheckoutInput {
  mode: "subscription" | "payment";
  userId: string;
  userEmail?: string;
  priceCentsUsd: number;
  currency?: string;
  itemName: string;
  successUrl: string;
  cancelUrl: string;
  metadata: Record<string, string>;
}

export interface CreatePortalInput {
  customerId: string;
  returnUrl: string;
}

export interface NormalizedPaymentEvent {
  provider: string;
  eventId: string;
  kind:
    | "checkout_completed"
    | "subscription_updated"
    | "subscription_deleted"
    | "invoice_paid"
    | "invoice_payment_failed"
    | "charge_refunded"
    | "ignored";
  userId?: string;
  subscriptionId?: string;
  status?: string;
  creditsToGrant?: number;
  grantType?: "subscription_grant" | "credit_purchase";
  description?: string;
  periodStartIso?: string;
  periodEndIso?: string;
  raw: unknown;
}

/**
 * Provider-agnostic payment adapter so Stripe can be swapped for any eligible provider.
 */
export interface PaymentProvider {
  readonly providerId: string;
  createCheckoutSession(input: CreateCheckoutInput): Promise<{ url: string; sessionId: string }>;
  createBillingPortalSession(input: CreatePortalInput): Promise<{ url: string }>;
  verifyAndParseWebhook(rawBody: string, signatureHeader: string | null): NormalizedPaymentEvent;
}
