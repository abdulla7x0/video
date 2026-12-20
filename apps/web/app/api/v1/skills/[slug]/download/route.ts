import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { canAccessSkillDownload, getServerEntitlements } from "@/lib/entitlements";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { getSkillBySlug } from "@/lib/skills/catalog";
import { buildSkillPackageZip } from "@/lib/skills/packager";
import { isSupabasePublicConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`download:${ip}`, { limit: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many downloads. Please wait a minute." } },
      { status: 429 },
    );
  }

  const { slug } = await context.params;
  const skill = getSkillBySlug(slug);
  if (!skill) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Skill not found." } },
      { status: 404 },
    );
  }

  // Strict server-side entitlement check — never trust client flags.
  const entitlements = await getServerEntitlements();
  if (!canAccessSkillDownload(skill, entitlements)) {
    return NextResponse.json(
      {
        error: {
          code: "UPGRADE_REQUIRED",
          message: "Pro subscription or bundle pack required to download this skill.",
          upgradeUrl: "/pricing",
        },
      },
      { status: 403 },
    );
  }

  // Log download event best-effort when Supabase is configured and skill exists in DB.
  if (isSupabasePublicConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data: dbSkill } = await supabase
        .from("skills")
        .select("id")
        .eq("slug", skill.slug)
        .maybeSingle();
      if (dbSkill?.id) {
        await supabase.from("downloads").insert({
          user_id: entitlements.userId,
          skill_id: dbSkill.id,
          skill_version: skill.version,
          agent_id: request.nextUrl.searchParams.get("agent") ?? "generic",
        });
      }
    } catch {
      // Non-fatal logging failure should not block entitled download.
    }
  }

  const zipBytes = buildSkillPackageZip(skill);
  const sha256 = crypto.createHash("sha256").update(zipBytes).digest("hex");
  const buffer = Buffer.from(zipBytes);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${skill.slug}-v${skill.version}.zip"`,
      "Content-Length": String(buffer.byteLength),
      "X-Skill-Version": skill.version,
      "X-Package-SHA256": sha256,
      "Cache-Control": "private, no-store",
    },
  });
}
