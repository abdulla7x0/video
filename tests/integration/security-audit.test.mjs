import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const SECRET_ENV_NAMES = [
  "SUPABASE_SECRET_KEY",
  "GEMINI_API_KEY",
  "FAL_KEY",
  "ELEVENLABS_API_KEY",
  "R2_SECRET_ACCESS_KEY",
  "R2_ACCESS_KEY_ID",
  "INNGEST_SIGNING_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "APP_ENCRYPTION_KEY",
  "WEBHOOK_SECRET",
];

function walkTsFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

describe("Phase 11 cross-cutting security audit", () => {
  const webRoot = path.resolve(process.cwd(), "apps/web");
  const allWebFiles = walkTsFiles(webRoot).filter((f) => !f.includes(".next"));

  it("never references server secrets inside client components", () => {
    for (const file of allWebFiles) {
      const content = fs.readFileSync(file, "utf8");
      const isClientComponent = /^\s*["']use client["']/.test(content);
      if (!isClientComponent) continue;
      for (const secret of SECRET_ENV_NAMES) {
        assert.equal(
          content.includes(`process.env.${secret}`),
          false,
          `Server secret ${secret} referenced in client component ${file}`,
        );
      }
      assert.equal(
        content.includes("createServiceRoleSupabaseClient"),
        false,
        `Service role client imported in client component ${file}`,
      );
    }
  });

  it("never runs FFmpeg, eval, or shell exec inside Next.js API routes", () => {
    const apiFiles = walkTsFiles(path.join(webRoot, "app/api"));
    for (const file of apiFiles) {
      const content = fs.readFileSync(file, "utf8");
      assert.doesNotMatch(content, /\bchild_process\b/, `child_process forbidden in ${file}`);
      assert.doesNotMatch(content, /\beval\s*\(/, `eval() forbidden in ${file}`);
      assert.doesNotMatch(content, /\bexec\s*\(/, `exec() forbidden in ${file}`);
    }
  });

  it("enforces signature verification and idempotency on all webhooks", () => {
    const falWebhook = fs.readFileSync(
      path.join(webRoot, "app/api/v1/webhooks/fal/route.ts"),
      "utf8",
    );
    const payWebhook = fs.readFileSync(
      path.join(webRoot, "app/api/v1/webhooks/payments/route.ts"),
      "utf8",
    );
    assert.match(falWebhook, /verifyHmacSignature\(/);
    assert.match(falWebhook, /DATABASE_TABLES\.webhookEvents/);
    assert.match(payWebhook, /verifyAndParseWebhook\(/);
    assert.match(payWebhook, /DATABASE_TABLES\.webhookEvents/);
  });

  it("protects costly generation and upload routes with rate limiting", () => {
    const rateLimitedRoutes = [
      "app/api/v1/generation/route.ts",
      "app/api/v1/generation/estimate/route.ts",
      "app/api/v1/references/upload/route.ts",
      "app/api/v1/references/url/route.ts",
    ];
    for (const rel of rateLimitedRoutes) {
      const src = fs.readFileSync(path.join(webRoot, rel), "utf8");
      assert.match(src, /checkRateLimit\(/, `Missing rate limiter in ${rel}`);
    }
  });

  it("configures mandatory HTTP security headers in next.config.ts", () => {
    const config = fs.readFileSync(path.join(webRoot, "next.config.ts"), "utf8");
    assert.match(config, /X-Content-Type-Options/);
    assert.match(config, /X-Frame-Options/);
    assert.match(config, /Referrer-Policy/);
    assert.match(config, /Strict-Transport-Security/);
  });

  it("keeps .env and .env.local absent from tracked project root", () => {
    assert.equal(fs.existsSync(path.resolve(process.cwd(), ".env")), false);
    assert.equal(fs.existsSync(path.resolve(process.cwd(), ".env.local")), false);
    assert.equal(fs.existsSync(path.resolve(process.cwd(), ".env.example")), true);
  });
});
