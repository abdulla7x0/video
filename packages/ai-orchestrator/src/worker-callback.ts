import crypto from "node:crypto";

export function signWorkerCallback(rawBody: string, secret: string): string {
  const hmac = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  return `sha256=${hmac}`;
}

export function verifyWorkerCallback(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string,
): boolean {
  if (!signatureHeader || !secret.trim()) return false;
  const expected = signWorkerCallback(rawBody, secret);
  const actual = signatureHeader.trim().startsWith("sha256=")
    ? signatureHeader.trim()
    : `sha256=${signatureHeader.trim()}`;

  const a = Buffer.from(actual, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.byteLength !== b.byteLength) return false;
  return crypto.timingSafeEqual(a, b);
}
