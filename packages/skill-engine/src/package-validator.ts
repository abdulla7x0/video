/**
 * Strict validator for declarative hosted skill packages.
 * Treats ALL uploaded packages as untrusted data:
 *   - ZERO executable scripts (.sh, .js, .ts, .py, .exe, .wasm, etc.) allowed
 *   - Blocks path traversal (..), absolute paths, backslashes, null bytes, .env, .git
 *   - Requires both skill.json and SKILL.md
 */
export const ALLOWED_DECLARATIVE_EXTENSIONS = new Set<string>([
  ".json",
  ".md",
  ".txt",
  ".yaml",
  ".yml",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
]);

export const FORBIDDEN_EXECUTABLE_EXTENSIONS = new Set<string>([
  ".sh",
  ".bash",
  ".zsh",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".jsx",
  ".py",
  ".rb",
  ".php",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".bat",
  ".cmd",
  ".ps1",
  ".wasm",
  ".zip",
  ".tar",
  ".gz",
]);

export interface DeclarativePackageValidationResult {
  valid: boolean;
  hasSkillJson: boolean;
  hasSkillMd: boolean;
  errors: string[];
}

function getExt(p: string): string {
  const base = p.split("/").pop() ?? p;
  const i = base.lastIndexOf(".");
  return i <= 0 ? "" : base.slice(i).toLowerCase();
}

export function validateDeclarativeSkillPackagePaths(
  paths: readonly string[],
): DeclarativePackageValidationResult {
  const errors: string[] = [];
  let hasSkillJson = false;
  let hasSkillMd = false;

  if (paths.length === 0) {
    errors.push("Skill package is empty.");
  }

  for (const raw of paths) {
    if (raw.endsWith("/")) continue;
    if (
      !raw ||
      raw.includes("\0") ||
      raw.includes("\\") ||
      raw.startsWith("/") ||
      /^[a-zA-Z]:/.test(raw) ||
      raw.split("/").some((seg) => seg === ".." || seg === "." || seg === ".env" || seg.startsWith(".env.") || seg === ".git")
    ) {
      errors.push(`Unsafe path rejected: ${raw}`);
      continue;
    }

    const ext = getExt(raw);
    if (FORBIDDEN_EXECUTABLE_EXTENSIONS.has(ext)) {
      errors.push(`Executable/script/archive file rejected in declarative skill package: ${raw}`);
      continue;
    }
    if (ext && !ALLOWED_DECLARATIVE_EXTENSIONS.has(ext)) {
      errors.push(`Unsupported extension "${ext}" rejected: ${raw}`);
      continue;
    }

    const parts = raw.split("/");
    const name = parts[parts.length - 1];
    if (name === "skill.json" && parts.length <= 2) hasSkillJson = true;
    if (name === "SKILL.md" && parts.length <= 2) hasSkillMd = true;
  }

  if (!hasSkillJson) errors.push("Declarative skill package must contain skill.json.");
  if (!hasSkillMd) errors.push("Declarative skill package must contain SKILL.md.");

  return {
    valid: errors.length === 0,
    hasSkillJson,
    hasSkillMd,
    errors,
  };
}
