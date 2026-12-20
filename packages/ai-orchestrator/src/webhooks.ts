import crypto from "node:crypto";

/**
 * Verifies an HMAC-SHA256 webhook signature using constant-time comparison.
 * Accepts raw hex or "sha256=<hex>" format.
 */
export function verifyHmacSignature(input: {
  rawBody: string;
  signatureHeader: string | null | undefined;
  secret: string;
}): boolean {
  if (!input.signatureHeader || !input.secret) return false;

  const providedHex = input.signatureHeader.trim().replace(/^sha256=/i, "");
  if (!/^[0-9a-f]{64}$/i.test(providedHex)) {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha256", input.secret)
    .update(input.rawBody, "utf8")
    .digest("hex");

  const providedBuf = Buffer.from(providedHex, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

export function buildCreditIdempotencyKey(
  kind: "reserve" | "refund",
  generationJobId: string,
): string {
  return `${kind}:${generationJobId}`;
}

export function computeRetryBackoffMs(
  attempt: number,
  baseMs = 2000,
  maxMs = 60_000,
): number {
  const safeAttempt = Math.max(1, Math.floor(attempt));
  const raw = baseMs * 2 ** (safeAttempt - 1);
  return Math.min(raw, maxMs);
}
