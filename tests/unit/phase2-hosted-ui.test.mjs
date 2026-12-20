import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const webRoot = path.resolve(process.cwd(), "apps/web");

describe("Phase 2 — Hosted Platform UI & Launch Catalog", () => {
  it("defines the 10 finalized launch skills (4 Free + 6 Premium) across short_form and long_form", () => {
    const src = fs.readFileSync(path.join(webRoot, "lib/skills/launch-catalog.ts"), "utf8");
    const slugs = [
      "stickman-explainer",
      "human-body-explainer",
      "gaming-story-shorts",
      "interesting-facts-shorts",
      "cinematic-history-documentary",
      "mystery-and-investigation",
      "emotional-storytelling",
      "realistic-science-explainer",
      "product-showcase",
      "long-form-educational-video",
    ];
    for (const slug of slugs) {
      assert.ok(src.includes(`slug: "${slug}"`), `Missing launch skill: ${slug}`);
    }
    assert.equal((src.match(/accessLevel:\s*"free"/g) ?? []).length, 4);
    assert.equal((src.match(/accessLevel:\s*"premium"/g) ?? []).length, 6);
    assert.equal((src.match(/format:\s*"short_form"/g) ?? []).length, 5);
    assert.equal((src.match(/format:\s*"long_form"/g) ?? []).length, 5);
  });

  it("discloses both separate payment flows honestly and avoids fake stats/unlimited claims", () => {
    const home = fs.readFileSync(path.join(webRoot, "components/marketing/home-landing-client.tsx"), "utf8");
    const pricing = fs.readFileSync(path.join(webRoot, "app/pricing/page.tsx"), "utf8");
    assert.match(home, /Create videos with AI-powered skills\./);
    assert.match(home, /Flow A — Our Platform/);
    assert.match(home, /Flow B — Your AI Providers/);
    assert.match(pricing, /never advertise unlimited/i);
  });

  it("provides /skills, /skills/[slug], /how-it-works, and /pricing routes", () => {
    for (const rel of [
      "app/skills/page.tsx",
      "app/skills/[slug]/page.tsx",
      "app/(marketing)/how-it-works/page.tsx",
      "app/pricing/page.tsx",
    ]) {
      assert.equal(fs.existsSync(path.join(webRoot, rel)), true, `Missing ${rel}`);
    }
  });

  it("includes real looping MP4 demo videos and JPG posters for all 10 launch skills", () => {
    const slugs = [
      "stickman-explainer",
      "human-body-explainer",
      "gaming-story-shorts",
      "interesting-facts-shorts",
      "cinematic-history-documentary",
      "mystery-and-investigation",
      "emotional-storytelling",
      "realistic-science-explainer",
      "product-showcase",
      "long-form-educational-video",
    ];
    for (const slug of slugs) {
      assert.equal(fs.existsSync(path.join(webRoot, `public/demos/${slug}.mp4`)), true, `Missing MP4: ${slug}`);
      assert.equal(fs.existsSync(path.join(webRoot, `public/demos/${slug}.jpg`)), true, `Missing poster: ${slug}`);
    }
  });
});
