import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  assertAllowlistedTools,
  compileProductionPlan,
  isAllowlistedTool,
  parseSkillManifest,
  validateDeclarativeSkillPackagePaths,
} from "../../packages/skill-engine/dist/index.js";

const stickmanManifest = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "skills/free/stickman-explainer/skill.json"), "utf8"),
);
const historyManifest = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "skills/premium/cinematic-history-documentary/skill.json"), "utf8"),
);

describe("Phase 4 — Declarative Skill Engine", () => {
  it("parses both real on-disk declarative skill manifests cleanly", () => {
    const stick = parseSkillManifest(stickmanManifest);
    const hist = parseSkillManifest(historyManifest);
    assert.equal(stick.executionMode, "declarative_allowlisted");
    assert.equal(stick.accessLevel, "free");
    assert.equal(hist.format, "long_form");
    assert.equal(hist.accessLevel, "premium");
  });

  it("enforces allowlisted tools and rejects arbitrary shell/eval tools", () => {
    assert.equal(isAllowlistedTool("llm.script"), true);
    assert.equal(isAllowlistedTool("worker.ffmpeg_render"), true);
    assert.equal(isAllowlistedTool("shell.exec"), false);
    assert.equal(isAllowlistedTool("js.eval"), false);
    assert.throws(() => assertAllowlistedTools(["llm.script", "shell.exec"]), /Disallowed tool/);
  });

  it("rejects executable scripts, nested archives, and path traversal in declarative packages", () => {
    const bad = validateDeclarativeSkillPackagePaths([
      "my-skill/skill.json",
      "my-skill/SKILL.md",
      "my-skill/scripts/run.sh",
      "my-skill/scripts/hack.js",
      "my-skill/config/.env",
      "../escape.md",
    ]);
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.some((e) => e.includes("run.sh")));
    assert.ok(bad.errors.some((e) => e.includes("hack.js")));
    assert.ok(bad.errors.some((e) => e.includes(".env")));
    assert.ok(bad.errors.some((e) => e.includes("../escape.md")));
  });

  it("accepts clean declarative skill packages", () => {
    const good = validateDeclarativeSkillPackagePaths([
      "stickman-explainer/skill.json",
      "stickman-explainer/SKILL.md",
      "stickman-explainer/schemas/input.schema.json",
      "stickman-explainer/instructions/script.md",
    ]);
    assert.equal(good.valid, true);
    assert.equal(good.errors.length, 0);
  });

  it("compiles batched long-form production plans and enforces premium access + duration bounds", () => {
    assert.throws(
      () =>
        compileProductionPlan({
          manifest: historyManifest,
          durationSeconds: 600,
          userHasPremium: false,
        }),
      /PREMIUM_SKILL_REQUIRED/,
    );

    assert.throws(
      () =>
        compileProductionPlan({
          manifest: stickmanManifest,
          durationSeconds: 600,
          userHasPremium: true,
        }),
      /short_form duration/,
    );

    const plan = compileProductionPlan({
      manifest: historyManifest,
      durationSeconds: 600,
      userHasPremium: true,
    });
    assert.equal(plan.format, "long_form");
    assert.equal(plan.aspectRatio, "16:9");
    assert.equal(plan.estimatedSceneCount, 50);
    assert.equal(plan.batches.length, 9); // 50 scenes / 6 per batch
    assert.equal(plan.profile.usesChapters, true);
  });
});
