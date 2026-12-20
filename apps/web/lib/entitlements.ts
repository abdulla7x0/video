import { isSupabasePublicConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { SkillDefinition } from "@/lib/skills/types";

export interface UserEntitlements {
  authenticated: boolean;
  userId: string | null;
  email: string | null;
  role: string;
  hasPro: boolean;
  subscriptionStatus: string | null;
  subscriptionPlan: string | null;
  gracePeriodActive: boolean;
  currentPeriodEnd: string | null;
  ownedPacks: string[];
  ownedSkills: string[];
  savedScriptsLimit: number;
}

const ANON_ENTITLEMENTS: UserEntitlements = {
  authenticated: false,
  userId: null,
  email: null,
  role: "guest",
  hasPro: false,
  subscriptionStatus: null,
  subscriptionPlan: null,
  gracePeriodActive: false,
  currentPeriodEnd: null,
  ownedPacks: [],
  ownedSkills: [],
  savedScriptsLimit: 10,
};

/**
 * Computes authoritative server-side entitlements for the current session user.
 * NEVER trust client-supplied plan/subscription flags.
 */
export async function getServerEntitlements(): Promise<UserEntitlements> {
  if (!isSupabasePublicConfigured()) {
    return ANON_ENTITLEMENTS;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return ANON_ENTITLEMENTS;

    const [profileRes, subRes, purchasesRes] = await Promise.all([
      supabase.from("profiles").select("role, status").eq("id", user.id).maybeSingle(),
      supabase
        .from("subscriptions")
        .select("plan, status, grace_period_ends_at, current_period_end")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("purchases")
        .select("item_type, item_slug, status")
        .eq("user_id", user.id)
        .eq("status", "completed"),
    ]);

    const role = (profileRes.data?.role as string | undefined) ?? "user";
    const sub = subRes.data;
    const now = Date.now();
    const graceActive = Boolean(
      sub?.status === "past_due" &&
        sub?.grace_period_ends_at &&
        new Date(sub.grace_period_ends_at).getTime() > now,
    );
    const hasPro =
      role === "admin" ||
      role === "super_admin" ||
      sub?.status === "active" ||
      sub?.status === "trialing" ||
      graceActive;

    const ownedPacks: string[] = [];
    const ownedSkills: string[] = [];
    for (const p of purchasesRes.data ?? []) {
      if (p.item_type === "pack") ownedPacks.push(p.item_slug);
      if (p.item_type === "skill") ownedSkills.push(p.item_slug);
    }

    return {
      authenticated: true,
      userId: user.id,
      email: user.email ?? null,
      role,
      hasPro,
      subscriptionStatus: sub?.status ?? null,
      subscriptionPlan: sub?.plan ?? null,
      gracePeriodActive: graceActive,
      currentPeriodEnd: sub?.current_period_end ?? null,
      ownedPacks,
      ownedSkills,
      savedScriptsLimit: hasPro ? Number.POSITIVE_INFINITY : 10,
    };
  } catch {
    return ANON_ENTITLEMENTS;
  }
}

export function canAccessSkillDownload(
  skill: Pick<SkillDefinition, "slug" | "isPremium" | "packSlug">,
  entitlements: UserEntitlements,
): boolean {
  if (!skill.isPremium) return true;
  if (entitlements.hasPro) return true;
  if (entitlements.ownedSkills.includes(skill.slug)) return true;
  if (skill.packSlug && entitlements.ownedPacks.includes(skill.packSlug)) return true;
  return false;
}
