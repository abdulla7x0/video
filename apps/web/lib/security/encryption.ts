import crypto from "node:crypto";

const CIPHER_ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;

/**
 * Derives a fixed 32-byte key from APP_ENCRYPTION_KEY (or an explicit secret).
 * Uses SHA-256 so any strong passphrase, base64, or hex string produces a valid AES-256 key.
 */
function deriveKey(secret: string): Buffer {
  const trimmed = secret.trim();
  if (!trimmed) {
    throw new Error("APP_ENCRYPTION_KEY is required to encrypt or decrypt user API keys.");
  }
  return crypto.createHash("sha256").update(trimmed, "utf8").digest();
}

/**
 * Encrypts a plaintext API key using AES-256-GCM.
 * Returns a versioned dot-delimited payload: `v1.<ivBase64>.<authTagBase64>.<ciphertextBase64>`.
 */
export function encryptSecret(plaintext: string, encryptionKey: string): string {
  const value = plaintext.trim();
  if (!value) {
    throw new Error("Cannot encrypt an empty secret.");
  }
  const key = deriveKey(encryptionKey);
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(CIPHER_ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1.${iv.toString("base64")}.${authTag.toString("base64")}.${encrypted.toString("base64")}`;
}

/**
 * Decrypts a value produced by `encryptSecret`.
 */
export function decryptSecret(payload: string, encryptionKey: string): string {
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Unsupported encrypted secret format.");
  }
  const [, ivB64, tagB64, dataB64] = parts;
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Malformed encrypted secret payload.");
  }
  const key = deriveKey(encryptionKey);
  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const ciphertext = Buffer.from(dataB64, "base64");

  const decipher = crypto.createDecipheriv(CIPHER_ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}

/**
 * Masks a raw API key for safe display in API responses and UI (never exposes the secret).
 */
export function maskApiKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (trimmed.length <= 8) {
    return "•".repeat(Math.max(trimmed.length, 4));
  }
  const prefix = trimmed.slice(0, 4);
  const suffix = trimmed.slice(-4);
  return `${prefix}••••${suffix}`;
}
