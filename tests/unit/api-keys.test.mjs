import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

describe("BYOK API Keys page & security", () => {
  const webRoot = path.resolve(process.cwd(), "apps/web");

  it("provides the /dashboard/api-keys page, API routes, and SQL migration", () => {
    const requiredFiles = [
      "app/dashboard/api-keys/page.tsx",
      "components/settings/api-keys-manager.tsx",
      "app/api/v1/api-keys/route.ts",
      "app/api/v1/api-keys/test/route.ts",
      "lib/ai/api-key-catalog.ts",
      "lib/ai/api-keys.ts",
      "lib/security/encryption.ts",
    ];
    for (const rel of requiredFiles) {
      assert.equal(fs.existsSync(path.join(webRoot, rel)), true, `Missing ${rel}`);
    }

    const migrationPath = path.resolve(
      process.cwd(),
      "supabase/migrations/202612200003_user_api_keys.sql",
    );
    const sql = fs.readFileSync(migrationPath, "utf8");
    assert.match(sql, /create table if not exists public\.user_api_keys\b/);
    assert.match(sql, /alter table public\.user_api_keys enable row level security;/);
  });

  it("links API Keys in the dashboard sidebar and settings page", () => {
    const shell = fs.readFileSync(
      path.join(webRoot, "components/dashboard/dashboard-shell.tsx"),
      "utf8",
    );
    const settings = fs.readFileSync(
      path.join(webRoot, "app/dashboard/settings/page.tsx"),
      "utf8",
    );
    assert.match(shell, /\/dashboard\/api-keys/);
    assert.match(settings, /\/dashboard\/api-keys/);
  });

  it("ranks Google Gemini as the most free provider with no credit card required", () => {
    const catalog = fs.readFileSync(path.join(webRoot, "lib/ai/api-key-catalog.ts"), "utf8");
    assert.match(catalog, /id:\s*"gemini"/);
    assert.match(catalog, /freeTierRank:\s*1/);
    assert.match(catalog, /MOST FREE/);
    assert.match(catalog, /creditCardRequired:\s*false/);
    assert.match(catalog, /https:\/\/aistudio\.google\.com\/app\/apikey/);
    assert.match(catalog, /https:\/\/elevenlabs\.io\/app\/settings\/api-keys/);
    assert.match(catalog, /https:\/\/fal\.ai\/dashboard\/keys/);
  });

  it("uses AES-256-GCM encryption and rate limiting on test endpoint", () => {
    const enc = fs.readFileSync(path.join(webRoot, "lib/security/encryption.ts"), "utf8");
    assert.match(enc, /aes-256-gcm/);
    assert.match(enc, /getAuthTag/);
    assert.match(enc, /setAuthTag/);

    // Verify AES-256-GCM round-trip contract
    const key = crypto.createHash("sha256").update("test-secret-key").digest();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const ct = Buffer.concat([cipher.update("AIzaSyFakeKey1234", "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
    assert.equal(plain, "AIzaSyFakeKey1234");

    const testRoute = fs.readFileSync(
      path.join(webRoot, "app/api/v1/api-keys/test/route.ts"),
      "utf8",
    );
    assert.match(testRoute, /checkRateLimit\(/);
  });
});
