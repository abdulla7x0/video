import { z } from "zod";
import { uuidSchema } from "./auth-projects";

export const ALLOWED_REFERENCE_MIME_TYPES = {
  "video/mp4": { maxBytes: 250 * 1024 * 1024, kind: "video", extensions: [".mp4"] },
  "video/quicktime": { maxBytes: 250 * 1024 * 1024, kind: "video", extensions: [".mov"] },
  "video/webm": { maxBytes: 250 * 1024 * 1024, kind: "video", extensions: [".webm"] },
  "image/jpeg": { maxBytes: 15 * 1024 * 1024, kind: "image", extensions: [".jpg", ".jpeg"] },
  "image/png": { maxBytes: 15 * 1024 * 1024, kind: "image", extensions: [".png"] },
  "audio/mpeg": { maxBytes: 30 * 1024 * 1024, kind: "audio", extensions: [".mp3"] },
  "audio/wav": { maxBytes: 30 * 1024 * 1024, kind: "audio", extensions: [".wav"] },
  "audio/x-wav": { maxBytes: 30 * 1024 * 1024, kind: "audio", extensions: [".wav"] },
} as const;

export type AllowedReferenceMimeType = keyof typeof ALLOWED_REFERENCE_MIME_TYPES;

export const allowedReferenceMimeSchema = z.enum([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "image/jpeg",
  "image/png",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
]);

export const referenceUploadRequestSchema = z
  .object({
    project_id: uuidSchema,
    filename: z.string().trim().min(1).max(200),
    mime_type: allowedReferenceMimeSchema,
    file_size: z.number().int().positive(),
    rights_confirmed: z.literal(true, {
      errorMap: () => ({
        message: "You must confirm you have the rights to process this reference file.",
      }),
    }),
  })
  .strict()
  .superRefine((data, ctx) => {
    const rule = ALLOWED_REFERENCE_MIME_TYPES[data.mime_type];
    if (data.file_size > rule.maxBytes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["file_size"],
        message: `File exceeds the maximum allowed size (${Math.round(rule.maxBytes / (1024 * 1024))} MB) for ${data.mime_type}.`,
      });
    }
  });

export type ReferenceUploadRequestInput = z.infer<typeof referenceUploadRequestSchema>;

export const referenceUrlRequestSchema = z
  .object({
    project_id: uuidSchema,
    url: z.string().trim().url().max(2048),
    rights_confirmed: z.literal(true, {
      errorMap: () => ({
        message: "You must confirm you have the rights to reference this URL.",
      }),
    }),
  })
  .strict();

export type ReferenceUrlRequestInput = z.infer<typeof referenceUrlRequestSchema>;

export function sanitizeReferenceFilename(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? "reference";
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned.slice(0, 120) || "reference";
}

export function buildReferenceStorageKey(input: {
  userId: string;
  projectId: string;
  assetId: string;
  filename: string;
}): string {
  const safeName = sanitizeReferenceFilename(input.filename);
  return `users/${input.userId}/projects/${input.projectId}/references/${input.assetId}/${safeName}`;
}

/**
 * Inspects file header magic bytes to reject spoofed MIME types
 * (e.g., executable renamed to .mp4 or .png).
 */
export function inspectFileMagicBytes(
  bytes: Uint8Array,
  claimedMimeType: AllowedReferenceMimeType,
): boolean {
  if (bytes.length < 12) return false;

  const b0 = bytes[0] ?? -1;
  const b1 = bytes[1] ?? -1;
  const b2 = bytes[2] ?? -1;
  const b3 = bytes[3] ?? -1;
  const b4 = bytes[4] ?? -1;
  const b5 = bytes[5] ?? -1;
  const b6 = bytes[6] ?? -1;
  const b7 = bytes[7] ?? -1;
  const b8 = bytes[8] ?? -1;
  const b9 = bytes[9] ?? -1;
  const b10 = bytes[10] ?? -1;
  const b11 = bytes[11] ?? -1;

  switch (claimedMimeType) {
    case "image/jpeg":
      return b0 === 0xff && b1 === 0xd8 && b2 === 0xff;
    case "image/png":
      return (
        b0 === 0x89 &&
        b1 === 0x50 &&
        b2 === 0x4e &&
        b3 === 0x47 &&
        b4 === 0x0d &&
        b5 === 0x0a &&
        b6 === 0x1a &&
        b7 === 0x0a
      );
    case "video/mp4":
    case "video/quicktime":
      // ISO BMFF containers store "ftyp" at offset 4..7
      return b4 === 0x66 && b5 === 0x74 && b6 === 0x79 && b7 === 0x70;
    case "video/webm":
      // EBML header
      return b0 === 0x1a && b1 === 0x45 && b2 === 0xdf && b3 === 0xa3;
    case "audio/wav":
    case "audio/x-wav":
      // "RIFF"...."WAVE"
      return (
        b0 === 0x52 &&
        b1 === 0x49 &&
        b2 === 0x46 &&
        b3 === 0x46 &&
        b8 === 0x57 &&
        b9 === 0x41 &&
        b10 === 0x56 &&
        b11 === 0x45
      );
    case "audio/mpeg":
      // "ID3" tag OR MPEG audio frame sync (0xFF 0xE0 mask)
      return (
        (b0 === 0x49 && b1 === 0x44 && b2 === 0x33) ||
        (b0 === 0xff && (b1 & 0xe0) === 0xe0)
      );
  }
}

const RESTRICTED_PLATFORMS = [
  "youtube.com",
  "youtu.be",
  "tiktok.com",
  "instagram.com",
  "facebook.com",
  "fb.watch",
  "x.com",
  "twitter.com",
  "vimeo.com",
] as const;

const DIRECT_MEDIA_EXTENSIONS = [".mp4", ".mov", ".webm", ".jpg", ".jpeg", ".png"] as const;

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower === "metadata.google.internal" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower === "::"
  ) {
    return true;
  }

  // Block bare decimal/hex/octal single-token IP representations (e.g. http://2130706433)
  if (/^\d+$/.test(lower) || /^0x[0-9a-f]+$/i.test(lower)) {
    return true;
  }

  // IPv6 private/link-local
  if (lower.includes(":")) {
    if (
      lower.startsWith("fc") ||
      lower.startsWith("fd") ||
      lower.startsWith("fe80") ||
      lower.startsWith("::ffff:")
    ) {
      return true;
    }
    return false;
  }

  // IPv4 check
  const parts = lower.split(".");
  if (parts.length === 4 && parts.every((p) => /^\d+$/.test(p))) {
    const [a, b] = parts.map(Number);
    if (a === undefined || b === undefined) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast/reserved
  }

  return false;
}

export interface ReferenceUrlValidationResult {
  allowed: boolean;
  policyStatus: "rejected_unsafe" | "requires_upload" | "permitted_direct";
  normalizedUrl?: string;
  hostname?: string;
  reason: string;
}

/**
 * SSRF-safe & rights-aware URL validation.
 * Never downloads arbitrary third-party platform URLs.
 */
export function validateReferenceUrl(rawUrl: string): ReferenceUrlValidationResult {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return {
      allowed: false,
      policyStatus: "rejected_unsafe",
      reason: "Invalid URL format.",
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      allowed: false,
      policyStatus: "rejected_unsafe",
      reason: "Only HTTPS reference URLs are allowed.",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      allowed: false,
      policyStatus: "rejected_unsafe",
      reason: "URLs containing embedded credentials are not permitted.",
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (isPrivateOrLoopbackHost(hostname)) {
    return {
      allowed: false,
      policyStatus: "rejected_unsafe",
      hostname,
      reason: "Private, loopback, link-local, or internal hostnames are blocked for security.",
    };
  }

  const isRestrictedPlatform = RESTRICTED_PLATFORMS.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
  );
  if (isRestrictedPlatform) {
    return {
      allowed: true,
      policyStatus: "requires_upload",
      normalizedUrl: parsed.toString(),
      hostname,
      reason:
        "Arbitrary downloading from this platform is not permitted. Please upload a video file you have the rights to use.",
    };
  }

  const lowerPath = parsed.pathname.toLowerCase();
  if (DIRECT_MEDIA_EXTENSIONS.some((ext) => lowerPath.endsWith(ext))) {
    return {
      allowed: true,
      policyStatus: "permitted_direct",
      normalizedUrl: parsed.toString(),
      hostname,
      reason: "HTTPS direct media reference registered. Server-side fetch must re-check DNS/IP before processing.",
    };
  }

  return {
    allowed: true,
    policyStatus: "requires_upload",
    normalizedUrl: parsed.toString(),
    hostname,
    reason:
      "This URL does not point to a direct supported media file. Upload a source file you have the rights to use for frame analysis.",
  };
}
