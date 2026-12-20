/**
 * Pure TypeScript ZIP builder & validator (zero external dependencies).
 * - `buildZipArchive`: creates a standards-compliant STORE-mode ZIP readable by
 *   macOS Finder/unzip, Windows Explorer, and Linux unzip.
 * - `parseZipEntries`: reads Central Directory metadata + validates paths, sizes,
 *   compression ratios, blocked extensions, and SKILL.md presence without extracting to disk.
 */

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i] ?? 0;
    crc = (CRC_TABLE[(crc ^ b) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipInputFile {
  path: string;
  content: string | Uint8Array;
}

export function buildZipArchive(files: readonly ZipInputFile[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const normalizedPath = file.path.replace(/^\/+/, "").replace(/\\/g, "/");
    const nameBytes = encoder.encode(normalizedPath);
    const dataBytes =
      typeof file.content === "string" ? encoder.encode(file.content) : file.content;
    const checksum = crc32(dataBytes);
    const size = dataBytes.byteLength;

    // Local file header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.byteLength);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // compression method: STORE
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0x5421, true); // mod date
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.byteLength, true);
    lv.setUint16(28, 0, true); // extra length
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central directory header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.byteLength);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.byteLength, true);
    cv.setUint16(30, 0, true); // extra len
    cv.setUint16(32, 0, true); // comment len
    cv.setUint16(34, 0, true); // disk start
    cv.setUint16(36, 0, true); // internal attrs
    cv.setUint32(38, 0, true); // external attrs
    cv.setUint32(42, offset, true); // local header offset
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.byteLength + dataBytes.byteLength;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.byteLength;

  // End of Central Directory (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.byteLength;
  const output = new Uint8Array(totalSize);
  let cursor = 0;
  for (const p of localParts) {
    output.set(p, cursor);
    cursor += p.byteLength;
  }
  for (const p of centralParts) {
    output.set(p, cursor);
    cursor += p.byteLength;
  }
  output.set(eocd, cursor);
  return output;
}

export interface ParsedZipEntry {
  path: string;
  compressedSize: number;
  uncompressedSize: number;
  method: number;
}

export interface ZipValidationReport {
  valid: boolean;
  entries: ParsedZipEntry[];
  totalCompressedBytes: number;
  totalUncompressedBytes: number;
  hasSkillMd: boolean;
  hasReadmeMd: boolean;
  executableFiles: string[];
  errors: string[];
  warnings: string[];
}

const MAX_ZIP_BYTES = 50 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 150 * 1024 * 1024;
const MAX_FILES = 500;
const MAX_RATIO = 100; // zip-bomb heuristic

const BLOCKED_EXTS = new Set([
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
  ".wasm",
  ".zip",
  ".tar",
  ".gz",
  ".7z",
  ".rar",
]);

const SCRIPT_EXTS = new Set([".sh", ".py", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx"]);

function extOf(path: string): string {
  const base = path.split("/").pop() ?? path;
  const idx = base.lastIndexOf(".");
  return idx <= 0 ? "" : base.slice(idx).toLowerCase();
}

export function validateZipBuffer(bytes: Uint8Array): ZipValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const entries: ParsedZipEntry[] = [];
  const executableFiles: string[] = [];

  if (bytes.byteLength > MAX_ZIP_BYTES) {
    return {
      valid: false,
      entries: [],
      totalCompressedBytes: bytes.byteLength,
      totalUncompressedBytes: 0,
      hasSkillMd: false,
      hasReadmeMd: false,
      executableFiles: [],
      errors: [`ZIP exceeds maximum allowed size (${MAX_ZIP_BYTES / (1024 * 1024)} MB).`],
      warnings: [],
    };
  }

  if (bytes.byteLength < 22) {
    return {
      valid: false,
      entries: [],
      totalCompressedBytes: bytes.byteLength,
      totalUncompressedBytes: 0,
      hasSkillMd: false,
      hasReadmeMd: false,
      executableFiles: [],
      errors: ["File is too small to be a valid ZIP archive."],
      warnings: [],
    };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Locate End of Central Directory (last 65KB max)
  let eocdOffset = -1;
  const searchStart = Math.max(0, bytes.byteLength - 65557);
  for (let i = bytes.byteLength - 22; i >= searchStart; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    return {
      valid: false,
      entries: [],
      totalCompressedBytes: bytes.byteLength,
      totalUncompressedBytes: 0,
      hasSkillMd: false,
      hasReadmeMd: false,
      executableFiles: [],
      errors: ["Invalid ZIP archive: missing central directory record."],
      warnings: [],
    };
  }

  const entryCount = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (entryCount > MAX_FILES) {
    errors.push(`ZIP contains ${entryCount} entries (max ${MAX_FILES}).`);
  }

  const decoder = new TextDecoder("utf-8", { fatal: false });
  let cursor = cdOffset;
  let totalCompressed = 0;
  let totalUncompressed = 0;
  let hasSkillMd = false;
  let hasReadmeMd = false;

  for (let i = 0; i < Math.min(entryCount, MAX_FILES); i++) {
    if (cursor + 46 > bytes.byteLength || view.getUint32(cursor, true) !== 0x02014b50) {
      errors.push("Corrupt ZIP central directory header.");
      break;
    }
    const method = view.getUint16(cursor + 10, true);
    const compSize = view.getUint32(cursor + 20, true);
    const uncompSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);

    const nameStart = cursor + 46;
    const nameEnd = nameStart + nameLen;
    if (nameEnd > bytes.byteLength) {
      errors.push("Corrupt ZIP entry filename boundary.");
      break;
    }

    const entryPath = decoder.decode(bytes.subarray(nameStart, nameEnd));
    cursor = nameEnd + extraLen + commentLen;

    if (entryPath.endsWith("/")) continue;

    // Security checks
    if (
      entryPath.includes("\0") ||
      entryPath.includes("\\") ||
      entryPath.startsWith("/") ||
      /^[a-zA-Z]:/.test(entryPath) ||
      entryPath.split("/").some((s) => s === ".." || s === "." || s === ".env" || s.startsWith(".env.") || s === ".git")
    ) {
      errors.push(`Unsafe path in archive: ${entryPath}`);
      continue;
    }

    const ext = extOf(entryPath);
    if (BLOCKED_EXTS.has(ext)) {
      errors.push(`Blocked file extension "${ext}" in ${entryPath}`);
      continue;
    }

    if (compSize > 0 && uncompSize / compSize > MAX_RATIO) {
      errors.push(`Suspicious compression ratio (possible zip bomb) in ${entryPath}`);
      continue;
    }

    totalCompressed += compSize;
    totalUncompressed += uncompSize;

    const parts = entryPath.split("/");
    const fileName = parts[parts.length - 1];
    if (fileName === "SKILL.md" && parts.length <= 2) hasSkillMd = true;
    if (fileName === "README.md" && parts.length <= 2) hasReadmeMd = true;
    if (SCRIPT_EXTS.has(ext)) executableFiles.push(entryPath);

    entries.push({ path: entryPath, compressedSize: compSize, uncompressedSize: uncompSize, method });
  }

  if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
    errors.push(`Uncompressed archive size exceeds ${MAX_UNCOMPRESSED_BYTES / (1024 * 1024)} MB.`);
  }
  if (!hasSkillMd) {
    errors.push("Archive must include SKILL.md at the package root or inside a single top-level folder.");
  }
  if (!hasReadmeMd) {
    warnings.push("README.md is recommended so beginners can understand setup steps.");
  }
  if (executableFiles.length > 0) {
    warnings.push(`Contains ${executableFiles.length} script file(s) requiring security review before approval.`);
  }

  return {
    valid: errors.length === 0,
    entries,
    totalCompressedBytes: totalCompressed,
    totalUncompressedBytes: totalUncompressed,
    hasSkillMd,
    hasReadmeMd,
    executableFiles,
    errors,
    warnings,
  };
}
