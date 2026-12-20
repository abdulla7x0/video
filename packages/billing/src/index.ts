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
