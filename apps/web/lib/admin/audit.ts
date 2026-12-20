import { DATABASE_TABLES } from "@ai-video-studio/database";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/admin";

export async function recordAdminAuditLog(input: {
  adminUserId: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: Record<string, unknown>;
}): Promise<void> {
  const admin = createServiceRoleSupabaseClient();
  await admin.from(DATABASE_TABLES.adminAuditLogs).insert({
    admin_user_id: input.adminUserId,
    action: input.action,
    target_type: input.targetType,
    target_id: input.targetId ?? null,
    details: input.details ?? {},
  });
}
