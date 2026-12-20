import fs from "node:fs";
import path from "node:path";

export interface CleanupResult {
  scanned: number;
  deleted: string[];
  skipped: string[];
}

/**
 * Deletes temporary worker files older than maxAgeMs strictly inside `baseTempDir`.
 * Refuses to follow paths outside `baseTempDir` to guard against path traversal.
 */
export function cleanupExpiredTempFiles(
  baseTempDir: string,
  maxAgeMs: number,
  nowMs: number = Date.now(),
): CleanupResult {
  const resolvedBase = path.resolve(baseTempDir);
  if (!fs.existsSync(resolvedBase)) {
    return { scanned: 0, deleted: [], skipped: [] };
  }

  const deleted: string[] = [];
  const skipped: string[] = [];
  let scanned = 0;

  for (const entry of fs.readdirSync(resolvedBase, { withFileTypes: true })) {
    const candidate = path.resolve(resolvedBase, entry.name);
    if (!candidate.startsWith(resolvedBase + path.sep)) {
      skipped.push(entry.name);
      continue;
    }

    scanned += 1;
    const stat = fs.lstatSync(candidate);
    if (stat.isSymbolicLink()) {
      skipped.push(entry.name);
      continue;
    }

    const ageMs = nowMs - stat.mtimeMs;
    if (ageMs >= maxAgeMs) {
      fs.rmSync(candidate, { recursive: true, force: true });
      deleted.push(candidate);
    }
  }

  return { scanned, deleted, skipped };
}
