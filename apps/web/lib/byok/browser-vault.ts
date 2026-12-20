"use client";

import type { ByokProviderId } from "./providers";
import { maskApiKeyPreview } from "./providers";

export interface StoredByokConfig {
  provider: ByokProviderId;
  model: string;
  customBaseUrl?: string;
  apiKey: string;
  syncEnabled: boolean;
  keyPreview: string;
  updatedAt: string;
}

const VAULT_STORAGE_KEY = "skillreel.byok.vault.v1";
const DB_NAME = "skillreel_keystore";
const STORE_NAME = "keys";
const KEY_ID = "device_aes_key";

async function getOrCreateDeviceCryptoKey(): Promise<CryptoKey | null> {
  if (typeof window === "undefined" || !window.crypto?.subtle) return null;

  try {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE_NAME)) {
          req.result.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    const existing = await new Promise<CryptoKey | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(KEY_ID);
      req.onsuccess = () => resolve(req.result as CryptoKey | undefined);
      req.onerror = () => reject(req.error);
    });

    if (existing) {
      db.close();
      return existing;
    }

    const generated = await window.crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      false, // non-extractable inside browser!
      ["encrypt", "decrypt"],
    );

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const req = tx.objectStore(STORE_NAME).put(generated, KEY_ID);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    db.close();
    return generated;
  } catch {
    return null;
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Saves the user's BYOK config encrypted with a non-extractable Web Crypto AES-256-GCM key
 * held in IndexedDB. The raw key never leaves the browser by default.
 */
export async function saveBrowserByokConfig(input: {
  provider: ByokProviderId;
  model: string;
  customBaseUrl?: string;
  apiKey: string;
  syncEnabled: boolean;
}): Promise<StoredByokConfig> {
  const record: StoredByokConfig = {
    provider: input.provider,
    model: input.model.trim(),
    customBaseUrl: input.customBaseUrl?.trim() || undefined,
    apiKey: input.apiKey.trim(),
    syncEnabled: input.syncEnabled,
    keyPreview: maskApiKeyPreview(input.apiKey),
    updatedAt: new Date().toISOString(),
  };

  const json = JSON.stringify(record);
  const cryptoKey = await getOrCreateDeviceCryptoKey();

  if (cryptoKey) {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(json);
    const cipherBuf = await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      cryptoKey,
      encoded,
    );
    const payload = {
      v: 1,
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(cipherBuf)),
      meta: {
        provider: record.provider,
        model: record.model,
        keyPreview: record.keyPreview,
        syncEnabled: record.syncEnabled,
        updatedAt: record.updatedAt,
      },
    };
    window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(payload));
  } else {
    throw new Error("Browser Web Crypto / IndexedDB is unavailable. Cannot store key securely.");
  }

  return record;
}

export async function loadBrowserByokConfig(): Promise<StoredByokConfig | null> {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { v: number; iv: string; ct: string };
    if (parsed.v !== 1 || !parsed.iv || !parsed.ct) return null;
    const cryptoKey = await getOrCreateDeviceCryptoKey();
    if (!cryptoKey) return null;

    const ivBytes = base64ToBytes(parsed.iv);
    const ctBytes = base64ToBytes(parsed.ct);
    const decrypted = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: ivBytes.buffer as ArrayBuffer },
      cryptoKey,
      ctBytes.buffer as ArrayBuffer,
    );
    return JSON.parse(new TextDecoder().decode(decrypted)) as StoredByokConfig;
  } catch {
    return null;
  }
}

export async function loadBrowserByokMeta(): Promise<{
  provider: ByokProviderId;
  model: string;
  keyPreview: string;
  syncEnabled: boolean;
  updatedAt: string;
} | null> {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {
      meta?: {
        provider: ByokProviderId;
        model: string;
        keyPreview: string;
        syncEnabled: boolean;
        updatedAt: string;
      };
    };
    return parsed.meta ?? null;
  } catch {
    return null;
  }
}

export async function wipeBrowserByokConfig(): Promise<void> {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(VAULT_STORAGE_KEY);
}
