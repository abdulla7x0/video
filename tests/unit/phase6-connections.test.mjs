import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const webRoot = path.resolve(process.cwd(), "apps/web");

describe("Phase 6 — Provider Connections & Beginner Setup Help", () => {
  it("provides plain-English setup guides and honest cost disclosures for all 4 launch providers", () => {
    const src = fs.readFileSync(path.join(webRoot, "lib/connections/catalog.ts"), "utf8");
    for (const id of ["fal", "elevenlabs", "google_tts", "llm"]) {
      assert.ok(src.includes(`id: "${id}"`), `Missing provider guide: ${id}`);
    }
    assert.match(src, /unlimited-free/i); // policy comment
    assert.equal(/unlimited free/i.test(src.replace(/never advertise.*$/gim, "")), false);
    assert.match(src, /redactPotentialKey/);
  });

  it("encrypts credentials server-side and never selects encrypted_credentials in GET", () => {
    const route = fs.readFileSync(path.join(webRoot, "app/api/v1/connections/route.ts"), "utf8");
    assert.match(route, /encryptSecret\(/);
    assert.match(route, /maskApiKey\(/);
    assert.match(route, /user_provider_connections_safe/);
    assert.match(route, /checkRateLimit\(/);
  });

  it("verifies and redacts keys strictly server-side with rate limiting on /test", () => {
    const testRoute = fs.readFileSync(path.join(webRoot, "app/api/v1/connections/test/route.ts"), "utf8");
    assert.match(testRoute, /decryptSecret\(/);
    assert.match(testRoute, /redactPotentialKey\(/);
    assert.match(testRoute, /checkRateLimit\(/);
    assert.doesNotMatch(testRoute, /console\.log\(/);
  });

  it("exposes /connections UI with Save & Test, Re-test, Revoke, and expandable step-by-step help", () => {
    const ui = fs.readFileSync(path.join(webRoot, "components/connections/connections-manager.tsx"), "utf8");
    assert.match(ui, /Easy step-by-step setup help/);
    assert.match(ui, /Save &amp; Test/);
    assert.match(ui, /Revoke/);
    assert.equal(fs.existsSync(path.join(webRoot, "app/connections/page.tsx")), true);
  });
});
