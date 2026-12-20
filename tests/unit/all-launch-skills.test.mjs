import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  assertAllowlistedTools,
  parseSkillManifest,
  validateDeclarativeSkillPackagePaths,
} from "../../packages/skill-engine/dist/index.js";

function collectRelativeFiles(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectRelativeFiles(full, base));
    } else {
      out.push(path.relative(base, full).replace(/\\/g, "/"));
    }
  }
  return out;
}

describe("All 10 on-disk launch skill packages", () => {
  const skillsRoot = path.resolve(process.cwd(), "skills");
  const freeDirs = fs.readdirSync(path.join(skillsRoot, "free"));
  const premiumDirs = fs.readdirSync(path.join(skillsRoot, "premium"));

  it("contains 4 free and 6 premium launch skill directories", () => {
    assert.equal(freeDirs.length, 4);
    assert.equal(premiumDirs.length, 6);
  });

  it("passes declarative validation, manifest parsing, and allowlisted tools on all 10 packages", () => {
    for (const [tier, dirs] of [
      ["free", freeDirs],
      ["premium", premiumDirs],
    ]) {
      for (const slug of dirs) {
        const pkgDir = path.join(skillsRoot, tier, slug);
        const relFiles = collectRelativeFiles(pkgDir).map((f) => `${slug}/${f}`);
        const check = validateDeclarativeSkillPackagePaths(relFiles);
        assert.equal(
          check.valid,
          true,
          `Invalid package ${tier}/${slug}: ${check.errors.join("; ")}`,
        );

        const manifestRaw = JSON.parse(fs.readFileSync(path.join(pkgDir, "skill.json"), "utf8"));
        const manifest = parseSkillManifest(manifestRaw);
        assert.equal(manifest.slug, slug);
        assert.equal(manifest.accessLevel, tier);
        assert.doesNotThrow(() => assertAllowlistedTools(manifest.allowedTools));
      }
    }
  });
});
