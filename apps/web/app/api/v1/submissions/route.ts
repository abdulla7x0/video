import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isAuthFailure, requireApiUser } from "@/lib/supabase/auth-guards";
import { validateZipBuffer } from "@/lib/zip";

const metaSchema = z.object({
  name: z.string().trim().min(3).max(100),
  slug: z.string().trim().min(3).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  tagline: z.string().trim().min(10).max(200),
  description: z.string().trim().min(20).max(4000),
  categorySlug: z.string().trim().min(2).max(60),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  isPremium: z.boolean().default(false),
  toolsRequired: z.array(z.string().trim().min(1)).max(20).default([]),
  externalApisNote: z.string().trim().max(500).optional(),
  hasPaidExternalApis: z.boolean().default(false),
  scriptTemplate: z.string().trim().min(10).max(8000),
  scriptRules: z.string().trim().min(10).max(8000),
  status: z.enum(["draft", "pending_review"]).default("pending_review"),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiUser();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json(
      { error: { code: "BAD_CONTENT_TYPE", message: "Upload must be multipart/form-data." } },
      { status: 400 },
    );
  }

  const form = await request.formData();
  const metaRaw = form.get("metadata");
  const file = form.get("package");

  if (typeof metaRaw !== "string" || !(file instanceof File)) {
    return NextResponse.json(
      { error: { code: "MISSING_FIELDS", message: "Metadata JSON and ZIP package are required." } },
      { status: 400 },
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(metaRaw);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_METADATA", message: "Metadata must be valid JSON." } },
      { status: 400 },
    );
  }

  const meta = metaSchema.safeParse(parsedJson);
  if (!meta.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: meta.error.issues[0]?.message ?? "Invalid metadata." } },
      { status: 400 },
    );
  }

  const arrayBuf = await file.arrayBuffer();
  const zipBytes = new Uint8Array(arrayBuf);
  const report = validateZipBuffer(zipBytes);

  if (!report.valid) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_ZIP_PACKAGE",
          message: "Skill package failed security/structure validation.",
          details: report.errors,
        },
      },
      { status: 400 },
    );
  }

  const sha256 = crypto.createHash("sha256").update(zipBytes).digest("hex");

  const { data: cat } = await auth.supabase
    .from("categories")
    .select("id")
    .eq("slug", meta.data.categorySlug)
    .maybeSingle();

  const { data: skill, error: skillErr } = await auth.supabase
    .from("skills")
    .insert({
      slug: meta.data.slug,
      name: meta.data.name,
      tagline: meta.data.tagline,
      description: meta.data.description,
      category_id: cat?.id ?? null,
      creator_id: auth.user.id,
      difficulty: meta.data.difficulty,
      is_premium: meta.data.isPremium,
      status: meta.data.status,
      tools_required: meta.data.toolsRequired,
      external_apis_note: meta.data.externalApisNote ?? null,
      has_paid_external_apis: meta.data.hasPaidExternalApis,
      script_template: meta.data.scriptTemplate,
      script_rules: meta.data.scriptRules,
      skill_md: "Included in uploaded ZIP package.",
      current_version: "1.0.0",
    })
    .select("id, slug, status")
    .single();

  if (skillErr || !skill) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not save skill submission (slug may already exist)." } },
      { status: 500 },
    );
  }

  const scanStatus = report.executableFiles.length > 0 ? "warning" : "passed";
  await auth.supabase.from("skill_versions").insert({
    skill_id: skill.id,
    version: "1.0.0",
    changelog: "Initial creator submission.",
    sha256_checksum: sha256,
    size_bytes: zipBytes.byteLength,
    file_count: report.entries.length,
    scan_status: scanStatus,
    executable_files: report.executableFiles,
    skill_md: "Included in uploaded ZIP package.",
    script_template: meta.data.scriptTemplate,
    script_rules: meta.data.scriptRules,
  });

  return NextResponse.json(
    {
      skill,
      validation: {
        fileCount: report.entries.length,
        scanStatus,
        warnings: report.warnings,
        sha256,
      },
    },
    { status: 201 },
  );
}
