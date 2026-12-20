import type { SkillOptionalFolder } from "./types";

export const SKILL_OPTIONAL_FOLDERS: readonly SkillOptionalFolder[] = [
  "references",
  "prompts",
  "scripts",
  "assets",
  "examples",
  "config",
] as const;

export const SKILL_PACKAGE_LIMITS = {
  maxZipSizeBytes: 50 * 1024 * 1024, // 50 MB
  maxUncompressedSizeBytes: 150 * 1024 * 1024, // 150 MB (zip-bomb guard)
  maxFileCount: 500,
  maxSingleFileBytes: 25 * 1024 * 1024, // 25 MB
  maxPathDepth: 8,
} as const;

/**
 * File extensions permitted inside uploaded skill packages.
 * Compiled binaries, installers, and archive-in-archive payloads are intentionally excluded.
 */
export const ALLOWED_PACKAGE_EXTENSIONS = new Set<string>([
  ".md",
  ".mdx",
  ".txt",
  ".json",
  ".yaml",
  ".yml",
  ".toml",
  ".csv",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".sh",
  ".css",
  ".html",
  ".svg",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".srt",
  ".vtt",
]);

export const BLOCKED_PACKAGE_EXTENSIONS = new Set<string>([
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".bat",
  ".cmd",
  ".ps1",
  ".msi",
  ".app",
  ".dmg",
  ".pkg",
  ".deb",
  ".rpm",
  ".jar",
  ".class",
  ".wasm",
  ".zip",
  ".tar",
  ".gz",
  ".7z",
  ".rar",
  ".bin",
]);

export const EXECUTABLE_SCRIPT_EXTENSIONS = new Set<string>([
  ".sh",
  ".py",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".jsx",
]);

export interface PackagePathCheckResult {
  safe: boolean;
  reason?: string;
}

export function getLowerExtension(filePath: string): string {
  const base = filePath.split("/").pop() ?? filePath;
  const dotIndex = base.lastIndexOf(".");
  if (dotIndex <= 0) return "";
  return base.slice(dotIndex).toLowerCase();
}

/**
 * Prevents Zip Slip / path traversal, absolute paths, null bytes, backslashes, and excessive nesting.
 */
export function isSafePackagePath(entryPath: string): PackagePathCheckResult {
  if (!entryPath || entryPath.length > 260) {
    return { safe: false, reason: "Entry path is empty or exceeds 260 characters." };
  }
  if (entryPath.includes("\0")) {
    return { safe: false, reason: "Entry path contains a null byte." };
  }
  if (entryPath.includes("\\")) {
    return { safe: false, reason: "Entry path must use forward slashes only." };
  }
  if (entryPath.startsWith("/") || /^[a-zA-Z]:/.test(entryPath)) {
    return { safe: false, reason: "Absolute paths are not allowed in skill packages." };
  }
  const segments = entryPath.split("/");
  if (segments.some((seg) => seg === ".." || seg === ".")) {
    return { safe: false, reason: "Path traversal segments are not allowed." };
  }
  if (segments.length > SKILL_PACKAGE_LIMITS.maxPathDepth) {
    return {
      safe: false,
      reason: `Path nesting exceeds maximum depth of ${SKILL_PACKAGE_LIMITS.maxPathDepth}.`,
    };
  }
  if (segments.some((seg) => seg === ".env" || seg.startsWith(".env.") || seg === ".git")) {
    return { safe: false, reason: "Sensitive dotfiles (.env, .git) are not allowed in packages." };
  }
  return { safe: true };
}

export function isExecutableScriptPath(entryPath: string): boolean {
  const ext = getLowerExtension(entryPath);
  return EXECUTABLE_SCRIPT_EXTENSIONS.has(ext);
}

export interface PackageFileListAudit {
  valid: boolean;
  hasSkillMd: boolean;
  hasReadmeMd: boolean;
  containsExecutableScripts: boolean;
  executableFiles: string[];
  errors: string[];
  warnings: string[];
}

/**
 * Audits a list of relative entry paths extracted from a skill package manifest/zip directory.
 * Note: Full ZIP byte inspection, compression-ratio checks, and quarantine live in Phase 6.
 */
export function auditSkillPackagePaths(entryPaths: readonly string[]): PackageFileListAudit {
  const errors: string[] = [];
  const warnings: string[] = [];
  const executableFiles: string[] = [];

  if (entryPaths.length === 0) {
    errors.push("Skill package is empty.");
  }
  if (entryPaths.length > SKILL_PACKAGE_LIMITS.maxFileCount) {
    errors.push(
      `Skill package contains ${entryPaths.length} files (max ${SKILL_PACKAGE_LIMITS.maxFileCount}).`,
    );
  }

  let hasSkillMd = false;
  let hasReadmeMd = false;

  for (const rawPath of entryPaths) {
    if (rawPath.endsWith("/")) continue; // directory entry
    const pathCheck = isSafePackagePath(rawPath);
    if (!pathCheck.safe) {
      errors.push(`${rawPath}: ${pathCheck.reason}`);
      continue;
    }

    const parts = rawPath.split("/");
    // Support either root-level `SKILL.md` or single wrapper `<slug>/SKILL.md`.
    const fileName = parts[parts.length - 1];
    if (fileName === "SKILL.md" && parts.length <= 2) {
      hasSkillMd = true;
    }
    if (fileName === "README.md" && parts.length <= 2) {
      hasReadmeMd = true;
    }

    const ext = getLowerExtension(rawPath);
    if (ext && BLOCKED_PACKAGE_EXTENSIONS.has(ext)) {
      errors.push(`${rawPath}: blocked file extension "${ext}".`);
      continue;
    }
    if (ext && !ALLOWED_PACKAGE_EXTENSIONS.has(ext)) {
      errors.push(`${rawPath}: unsupported file extension "${ext}".`);
      continue;
    }

    if (isExecutableScriptPath(rawPath)) {
      executableFiles.push(rawPath);
    }
  }

  if (!hasSkillMd) {
    errors.push("Skill package must contain SKILL.md at the package root.");
  }
  if (!hasReadmeMd) {
    warnings.push("README.md is missing; adding one is strongly recommended for beginners.");
  }
  if (executableFiles.length > 0) {
    warnings.push(
      `Package contains ${executableFiles.length} script/code file(s) requiring security review and user warning disclosure.`,
    );
  }

  return {
    valid: errors.length === 0,
    hasSkillMd,
    hasReadmeMd,
    containsExecutableScripts: executableFiles.length > 0,
    executableFiles,
    errors,
    warnings,
  };
}
