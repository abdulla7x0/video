import { NextResponse, type NextRequest } from "next/server";
import { filterSkills, getAllToolNames, SKILL_CATEGORIES } from "@/lib/skills/catalog";
import type { SkillDifficulty } from "@/lib/skills/types";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const skills = filterSkills({
    q: sp.get("q") ?? undefined,
    category: sp.get("category") ?? undefined,
    difficulty: (sp.get("difficulty") as SkillDifficulty | "all" | null) ?? "all",
    tier: (sp.get("tier") as "all" | "free" | "pro" | null) ?? "all",
    tool: sp.get("tool") ?? undefined,
    agent: sp.get("agent") ?? undefined,
    sort: (sp.get("sort") as "popular" | "new" | "top_rated" | null) ?? "popular",
  });

  return NextResponse.json({
    skills,
    total: skills.length,
    categories: SKILL_CATEGORIES,
    tools: getAllToolNames(),
  });
}
