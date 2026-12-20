import { NextResponse, type NextRequest } from "next/server";
import { getSkillBySlug } from "@/lib/skills/catalog";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const skill = getSkillBySlug(slug);
  if (!skill) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Skill not found." } },
      { status: 404 },
    );
  }
  return NextResponse.json({ skill });
}
