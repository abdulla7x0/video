import { NextResponse } from "next/server";
import { DATABASE_TABLES, isAdminRole, type ProfileRow } from "@ai-video-studio/database";
import { isSupabasePublicConfigured } from "./config";
import { createServerSupabaseClient } from "./server";

export interface AuthenticatedContext {
  user: { id: string; email: string | undefined };
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
}

export interface ApiAuthFailure {
  errorResponse: NextResponse;
}

export async function requireApiUser(): Promise<AuthenticatedContext | ApiAuthFailure> {
  if (!isSupabasePublicConfigured()) {
    return {
      errorResponse: NextResponse.json(
        {
          error: {
            code: "SUPABASE_NOT_CONFIGURED",
            message:
              "Supabase environment variables are not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
          },
        },
        { status: 503 },
      ),
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      errorResponse: NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
        { status: 401 },
      ),
    };
  }

  return { user: { id: user.id, email: user.email }, supabase };
}

export async function requireApiAdmin(): Promise<
  (AuthenticatedContext & { profile: ProfileRow }) | ApiAuthFailure
> {
  const auth = await requireApiUser();
  if ("errorResponse" in auth) {
    return auth;
  }

  const { data: profile, error } = await auth.supabase
    .from(DATABASE_TABLES.profiles)
    .select("*")
    .eq("id", auth.user.id)
    .maybeSingle<ProfileRow>();

  if (error || !profile || profile.status !== "active" || !isAdminRole(profile.role)) {
    return {
      errorResponse: NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Administrator access required." } },
        { status: 403 },
      ),
    };
  }

  return { ...auth, profile };
}

export function isAuthFailure(
  result: AuthenticatedContext | ApiAuthFailure,
): result is ApiAuthFailure {
  return "errorResponse" in result;
}
