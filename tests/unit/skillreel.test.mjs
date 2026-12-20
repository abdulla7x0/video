import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const webRoot = path.resolve(process.cwd(), "apps/web");

describe("SkillReel configuration & branding", () => {
  it("keeps branding renameable from one single config file", () => {
    const cfg = fs.readFileSync(path.join(webRoot, "lib/site-config.ts"), "utf8");
    assert.match(cfg, /name:\s*"SkillReel"/);
    assert.match(cfg, /proMonthlyCents:\s*500/);
    assert.match(cfg, /proYearlyCents:\s*4800/);
    assert.match(cfg, /creatorMarketplaceEnabled:\s*false/);
    assert.match(cfg, /refundWindowDays:\s*7/);
  });
});

describe("SkillReel 11 seeded skills catalog", () => {
  const freeSrc = fs.readFileSync(path.join(webRoot, "lib/skills/catalog-free.ts"), "utf8");
  const proSrc = fs.readFileSync(path.join(webRoot, "lib/skills/catalog-pro.ts"), "utf8");
  const combined = freeSrc + "\n" + proSrc;

  it("seeds all 11 real Video Style Skills with zero lorem ipsum", () => {
    const expectedSlugs = [
      "3d-stickman",
      "reference-video-analyzer",
      "script-to-storyboard",
      "auto-captions-and-editing",
      "vox-style-documentary",
      "pixel-3d",
      "roblox-story",
      "photorealistic-3d",
      "fern-style-documentary",
      "2d-animation",
      "faceless-youtube-shorts",
    ];
    for (const slug of expectedSlugs) {
      assert.ok(combined.includes(`slug: "${slug}"`), `Missing seeded skill: ${slug}`);
    }
    assert.equal(/lorem ipsum/i.test(combined), false, "Catalog must not contain lorem ipsum");
  });

  it("includes scriptTemplate, scriptRules, and skillMd on every seeded skill", () => {
    assert.equal((combined.match(/scriptTemplate:/g) ?? []).length, 11);
    assert.equal((combined.match(/scriptRules:/g) ?? []).length, 11);
    assert.equal((combined.match(/skillMd:/g) ?? []).length, 11);
  });
});

describe("SkillReel BYOK security & proxy invariants", () => {
  it("encrypts browser keys using Web Crypto AES-GCM with non-extractable key", () => {
    const vault = fs.readFileSync(path.join(webRoot, "lib/byok/browser-vault.ts"), "utf8");
    assert.match(vault, /AES-GCM/);
    assert.match(vault, /indexedDB\.open/);
    assert.match(vault, /wipeBrowserByokConfig/);
    // Non-extractable flag (false)
    assert.match(vault, /false,\s*\/\/\s*non-extractable/);
  });

  it("keeps stateless proxy rate-limited, SSRF-protected, and free of console.log", () => {
    const proxy = fs.readFileSync(path.join(webRoot, "app/api/v1/ai/proxy/route.ts"), "utf8");
    assert.match(proxy, /checkRateLimit\(/);
    assert.match(proxy, /isSafeHttpsEndpoint\(/);
    assert.doesNotMatch(proxy, /console\.log\(/);
  });

  it("enforces server-side entitlement check on skill ZIP downloads", () => {
    const dl = fs.readFileSync(path.join(webRoot, "app/api/v1/skills/[slug]/download/route.ts"), "utf8");
    assert.match(dl, /canAccessSkillDownload\(/);
    assert.match(dl, /UPGRADE_REQUIRED/);
    assert.match(dl, /application\/zip/);
  });

  it("enforces Stripe webhook signature verification and idempotency", () => {
    const wh = fs.readFileSync(path.join(webRoot, "app/api/v1/stripe/webhook/route.ts"), "utf8");
    assert.match(wh, /constructEvent\(/);
    assert.match(wh, /webhook_events/);
    assert.match(wh, /invoice\.payment_failed/);
    assert.match(wh, /grace_period_ends_at/);
  });

  it("enforces strict CSP and security headers in next.config.ts", () => {
    const cfg = fs.readFileSync(path.join(webRoot, "next.config.ts"), "utf8");
    assert.match(cfg, /Content-Security-Policy/);
    assert.match(cfg, /api\.anthropic\.com/);
    assert.match(cfg, /generativelanguage\.googleapis\.com/);
  });

  it("includes RLS on every core table in SkillReel SQL migration", () => {
    const sql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/202612210001_skillreel_schema.sql"),
      "utf8",
    );
    const requiredTables = [
      "profiles",
      "creator_profiles",
      "categories",
      "tags",
      "skills",
      "skill_versions",
      "skill_tags",
      "downloads",
      "reviews",
      "favorites",
      "feature_votes",
      "reports",
      "subscriptions",
      "purchases",
      "scripts",
      "script_versions",
      "user_ai_settings",
      "audit_logs",
      "webhook_events",
    ];
    for (const tbl of requiredTables) {
      assert.match(sql, new RegExp(`alter table public\\.${tbl} enable row level security`, "i"), `Missing RLS on ${tbl}`);
    }
  });
});

describe("SkillReel multi-provider Audio Manager & enriched ZIP package", () => {
  it("defines all 5 TTS adapters and forbids silent fallback", () => {
    const src = fs.readFileSync(path.join(webRoot, "lib/audio/providers.ts"), "utf8");
    for (const id of ["piper", "elevenlabs", "google-tts", "openai-tts", "huggingface"]) {
      assert.ok(src.includes(`id: "${id}"`), `Missing TTS adapter: ${id}`);
    }
    assert.match(src, /NEVER silently switch/i);
    assert.match(src, /loudnorm=I=-14/);
  });

  it("packages instructions/, audio/, scripts/audio-processing/, and config/audio-providers.json", () => {
    const pkg = fs.readFileSync(path.join(webRoot, "lib/skills/packager.ts"), "utf8");
    for (const entry of [
      "instructions/research.md",
      "instructions/audio-production.md",
      "audio/providers.md",
      "audio/narration.md",
      "audio/music.md",
      "audio/sound-effects.md",
      "config/audio-providers.json",
      "scripts/audio-processing/mix_audio.sh",
    ]) {
      assert.ok(pkg.includes(entry), `Missing ZIP entry: ${entry}`);
    }
  });
});
