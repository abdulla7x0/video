import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AGENT_ADAPTERS,
  INITIAL_SKILL_CATEGORIES,
  auditSkillPackagePaths,
  getAllAgentAdapters,
  getInitialCategoryBySlug,
  isSafePackagePath,
  skillManifestSchema,
} from "../../packages/skill-spec/dist/index.js";

describe("skill-spec initial categories", () => {
  it("defines the 7 core categories A–G with unique slugs", () => {
    assert.equal(INITIAL_SKILL_CATEGORIES.length, 7);
    const slugs = new Set(INITIAL_SKILL_CATEGORIES.map((c) => c.slug));
    assert.equal(slugs.size, 7);
    assert.equal(getInitialCategoryBySlug("3d-video")?.name, "3D Video");
    assert.equal(getInitialCategoryBySlug("video-editing")?.name, "Video Editing");
    assert.equal(getInitialCategoryBySlug("technical-skills")?.name, "Technical Skills");
  });
});

describe("skill-spec agent adapters", () => {
  it("includes Antigravity, Claude Code, and Generic without fake one-click claims", () => {
    const adapters = getAllAgentAdapters();
    assert.equal(adapters.length, 3);
    assert.ok(AGENT_ADAPTERS.antigravity);
    assert.ok(AGENT_ADAPTERS["claude-code"]);
    assert.ok(AGENT_ADAPTERS.generic);
    assert.equal(
      adapters.every((a) => a.supportsOneClickInstall === false && a.manualInstallSteps.length > 0),
      true,
    );
  });
});

describe("skill-spec package path safety & auditing", () => {
  it("blocks path traversal, absolute paths, backslashes, null bytes, and dotfiles", () => {
    assert.equal(isSafePackagePath("../etc/passwd").safe, false);
    assert.equal(isSafePackagePath("scripts/../../secret.txt").safe, false);
    assert.equal(isSafePackagePath("/abs/SKILL.md").safe, false);
    assert.equal(isSafePackagePath("C:\\Windows\\SKILL.md").safe, false);
    assert.equal(isSafePackagePath("SKILL.md\0.png").safe, false);
    assert.equal(isSafePackagePath("config/.env").safe, false);
    assert.equal(isSafePackagePath(".git/config").safe, false);
    assert.equal(isSafePackagePath("my-skill/prompts/scene.md").safe, true);
  });

  it("audits valid flexible packages and flags executable scripts", () => {
    const audit = auditSkillPackagePaths([
      "3d-stickman-storytelling/SKILL.md",
      "3d-stickman-storytelling/README.md",
      "3d-stickman-storytelling/prompts/storyboard.md",
      "3d-stickman-storytelling/scripts/export.py",
    ]);
    assert.equal(audit.valid, true);
    assert.equal(audit.hasSkillMd, true);
    assert.equal(audit.hasReadmeMd, true);
    assert.equal(audit.containsExecutableScripts, true);
    assert.deepEqual(audit.executableFiles, ["3d-stickman-storytelling/scripts/export.py"]);
    assert.equal(audit.errors.length, 0);
    assert.ok(audit.warnings.length > 0);
  });

  it("rejects missing SKILL.md, blocked binaries, and nested archives", () => {
    const audit = auditSkillPackagePaths([
      "bad-skill/README.md",
      "bad-skill/scripts/run.exe",
      "bad-skill/assets/bundle.zip",
    ]);
    assert.equal(audit.valid, false);
    assert.equal(audit.hasSkillMd, false);
    assert.ok(audit.errors.some((e) => e.includes("SKILL.md")));
    assert.ok(audit.errors.some((e) => e.includes(".exe")));
    assert.ok(audit.errors.some((e) => e.includes(".zip")));
  });
});

describe("skill-spec manifest validation", () => {
  const baseManifest = {
    slug: "3d-stickman-storytelling",
    name: "3D Stickman Storytelling",
    version: "1.0.0",
    shortDescription: "Workflow for expressive 2D stickman characters inside cinematic 3D worlds.",
    categorySlug: "3d-video",
    tags: ["3d", "stickman", "storytelling"],
    origin: "official",
    pricingModel: "free",
    license: "MIT",
    entryFile: "SKILL.md",
    readmeFile: "README.md",
    dependencies: [],
    externalApis: [],
    supportedAgents: ["antigravity", "claude-code", "generic"],
    disclosure: {
      whatItDoes: "Guides your AI agent through scripting, staging, and rendering stickman scenes.",
      outputTypes: ["Storyboard JSON", "Three.js scene project"],
      supportedAgents: ["antigravity", "claude-code", "generic"],
      requiredTools: ["Node.js 20+"],
      externalApisRequired: false,
      hasPaidExternalApis: false,
      howToInstallSummary: "Download the ZIP and extract into your agent skills folder.",
      howToUseSummary: "Provide your topic and ask the agent to follow SKILL.md.",
      filesCreatedOrModified: ["./scenes/", "./output/"],
      knownLimitations: ["Requires local browser or Three.js tooling for previews."],
    },
    containsExecutableScripts: false,
  };

  it("accepts a compliant manifest", () => {
    const result = skillManifestSchema.safeParse(baseManifest);
    assert.equal(result.success, true);
  });

  it("enforces honest disclosure when paid external APIs are listed", () => {
    const misleading = {
      ...baseManifest,
      externalApis: [
        {
          provider: "Example Paid TTS",
          purpose: "Optional voiceover synthesis",
          required: false,
          hasFreeTier: false,
          requiresPaidAccount: true,
        },
      ],
    };
    const result = skillManifestSchema.safeParse(misleading);
    assert.equal(result.success, false);
    if (!result.success) {
      assert.ok(
        result.error.issues.some((i) => i.path.join(".") === "disclosure.hasPaidExternalApis"),
      );
    }
  });
});
