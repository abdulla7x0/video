import { NextResponse } from "next/server";
import { DATABASE_TABLES } from "@ai-video-studio/database";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";
import { isAuthFailure, requireApiAdmin } from "@/lib/supabase/auth-guards";

export async function GET() {
  const auth = await requireApiAdmin();
  if (isAuthFailure(auth)) return auth.errorResponse;

  const admin = createServiceRoleSupabaseClient();
  const { data: users, error } = await admin
    .from(DATABASE_TABLES.profiles)
    .select("id, username, full_name, role, status, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json(
      { error: { code: "ADMIN_USERS_FETCH_FAILED", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({ users: users ?? [] }, { status: 200 });
}
