import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildReferenceStorageKey,
  inspectFileMagicBytes,
  referenceUploadRequestSchema,
  sanitizeReferenceFilename,
  validateReferenceUrl,
} from "../../packages/validation/dist/index.js";

describe("Phase 4 reference upload validation & magic bytes", () => {
  it("sanitizes path traversal and builds private user-scoped storage keys", () => {
    assert.equal(sanitizeReferenceFilename("../../evil script (1).MP4"), "evil-script-1-.mp4");
    const key = buildReferenceStorageKey({
      userId: "user-123",
      projectId: "proj-456",
      assetId: "asset-789",
      filename: "../demo.mp4",
    });
    assert.equal(key, "users/user-123/projects/proj-456/references/asset-789/demo.mp4");
  });

  it("enforces rights confirmation and max file sizes", () => {
    const valid = referenceUploadRequestSchema.safeParse({
      project_id: "00000000-0000-4000-8000-000000000001",
      filename: "clip.mp4",
      mime_type: "video/mp4",
      file_size: 1024 * 1024,
      rights_confirmed: true,
    });
    assert.equal(valid.success, true);

    const noRights = referenceUploadRequestSchema.safeParse({
      project_id: "00000000-0000-4000-8000-000000000001",
      filename: "clip.mp4",
      mime_type: "video/mp4",
      file_size: 1024,
      rights_confirmed: false,
    });
    assert.equal(noRights.success, false);

    const tooBig = referenceUploadRequestSchema.safeParse({
      project_id: "00000000-0000-4000-8000-000000000001",
      filename: "photo.png",
      mime_type: "image/png",
      file_size: 50 * 1024 * 1024,
      rights_confirmed: true,
    });
    assert.equal(tooBig.success, false);
  });

  it("validates genuine magic bytes and rejects spoofed files", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const mp4 = new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
    const fakeExe = new Uint8Array([0x4d, 0x5a, 0x90, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

    assert.equal(inspectFileMagicBytes(png, "image/png"), true);
    assert.equal(inspectFileMagicBytes(mp4, "video/mp4"), true);
    assert.equal(inspectFileMagicBytes(webm, "video/webm"), true);
    assert.equal(inspectFileMagicBytes(fakeExe, "video/mp4"), false);
    assert.equal(inspectFileMagicBytes(fakeExe, "image/png"), false);
  });
});

describe("Phase 4 SSRF & URL platform policy protection", () => {
  it("blocks non-HTTPS, loopback, private IP, metadata, and credentialed URLs", () => {
    assert.equal(validateReferenceUrl("http://example.com/a.mp4").allowed, false);
    assert.equal(validateReferenceUrl("https://localhost/a.mp4").allowed, false);
    assert.equal(validateReferenceUrl("https://127.0.0.1/a.mp4").allowed, false);
    assert.equal(validateReferenceUrl("https://169.254.169.254/latest/meta-data").allowed, false);
    assert.equal(validateReferenceUrl("https://10.0.0.5/internal.mp4").allowed, false);
    assert.equal(validateReferenceUrl("https://192.168.1.10/cam.mp4").allowed, false);
    assert.equal(validateReferenceUrl("https://user:pass@example.com/a.mp4").allowed, false);
    assert.equal(validateReferenceUrl("https://2130706433/a.mp4").allowed, false);
    assert.equal(validateReferenceUrl("https://[::1]/a.mp4").allowed, false);
  });

  it("flags restricted platforms as requires_upload instead of scraping", () => {
    const yt = validateReferenceUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    assert.equal(yt.allowed, true);
    assert.equal(yt.policyStatus, "requires_upload");

    const tt = validateReferenceUrl("https://www.tiktok.com/@creator/video/123");
    assert.equal(tt.policyStatus, "requires_upload");
  });

  it("accepts direct HTTPS media URLs as permitted_direct", () => {
    const direct = validateReferenceUrl("https://cdn.example.org/sample.mp4");
    assert.equal(direct.allowed, true);
    assert.equal(direct.policyStatus, "permitted_direct");
  });
});
