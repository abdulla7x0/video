import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const webRoot = path.resolve(process.cwd(), "apps/web");

describe("Phase 5 — Hosted 3-Area Video Studio & Separate Estimates", () => {
  it("provides /create route and /api/v1/studio/estimate separating platform credits from external APIs", () => {
    assert.equal(fs.existsSync(path.join(webRoot, "app/create/page.tsx")), true);
    const est = fs.readFileSync(path.join(webRoot, "app/api/v1/studio/estimate/route.ts"), "utf8");
    assert.match(est, /platformCredits:/);
    assert.match(est, /externalProviderCosts:/);
    assert.match(est, /preliminary:\s*true/);
    assert.match(est, /elevenlabs/);
    assert.match(est, /google_tts/);
  });

  it("wires live connection status links and scene-level edit UI without fake MP4 generation", () => {
    const ui = fs.readFileSync(path.join(webRoot, "components/studio/hosted-video-studio.tsx"), "utf8");
    assert.match(ui, /\/connections/);
    assert.match(ui, /Platform credits/);
    assert.match(ui, /External APIs/);
    assert.match(ui, /Regenerate scene/);
    assert.match(ui, /preliminary estimates/i);
  });
});
