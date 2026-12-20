import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  assertAllowlistedTools,
  parseSkillManifest,
  validateDeclarativeSkillPackagePaths,
} from "@ai-video-studio/skill-engine";
import { isAuthFailure, requireApiAdmin } from "@/lib/supabase/auth-guards";

const bodySchema = z.object({
  entryPaths: z.array(z.string()).min(1).max(500),
  manifest: z.unknown(),
});

/**
 * Admin-only validation endpoint for declarative skill packages.
 * Rejects ALL executable scripts, path traversal, and non-allowlisted tools.
 */
export async function POST(request: NextRequest) {
  const auth = await requireApiAdmin();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Provide entryPaths and manifest." } },
      { status: 400 },
    );
  }

  const pkgCheck = validateDeclarativeSkillPackagePaths(parsed.data.entryPaths);
  if (!pkgCheck.valid) {
    return NextResponse.json(
      { ok: false, stage: "package_paths", errors: pkgCheck.errors },
      { status: 400 },
    );
  }

  try {
    const manifest = parseSkillManifest(parsed.data.manifest);
    assertAllowlistedTools(manifest.allowedTools);
    return NextResponse.json({
      ok: true,
      manifest: {
        slug: manifest.slug,
        version: manifest.version,
        format: manifest.format,
        accessLevel: manifest.accessLevel,
        executionMode: manifest.executionMode,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        stage: "manifest_or_tools",
        errors: [err instanceof Error ? err.message : "Invalid manifest."],
      },
      { status: 400 },
    );
  }
}
