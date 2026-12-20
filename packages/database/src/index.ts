import type {
  AccountStatus,
  JobStatus,
  OutputSettings,
  StudioSlug,
  UserRole,
} from "@ai-video-studio/shared-types";

/**
 * Canonical table names matching supabase/migrations/202612200001_initial_schema.sql.
 */
export const DATABASE_TABLES = {
  profiles: "profiles",
  plans: "plans",
  subscriptions: "subscriptions",
  creditWallets: "credit_wallets",
  creditTransactions: "credit_transactions",
  studios: "studios",
  projects: "projects",
  referenceAssets: "reference_assets",
  styleProfiles: "style_profiles",
  scripts: "scripts",
  storyboards: "storyboards",
  scenes: "scenes",
  generationJobs: "generation_jobs",
  providerTasks: "provider_tasks",
  mediaAssets: "media_assets",
  renderJobs: "render_jobs",
  exports: "exports",
  webhookEvents: "webhook_events",
  adminAuditLogs: "admin_audit_logs",
  supportTickets: "support_tickets",
} as const;

export type DatabaseTableName = (typeof DATABASE_TABLES)[keyof typeof DATABASE_TABLES];

export type ProjectStatus =
  | "draft"
  | "queued"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled";

export interface ProfileRow {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  status: AccountStatus;
  created_at: string;
  updated_at: string;
}

export interface PlanRow {
  id: string;
  name: string;
  monthly_price_cents: number;
  monthly_credits: number;
  is_active: boolean;
  features: Record<string, unknown>;
  created_at: string;
}

export interface CreditWalletRow {
  user_id: string;
  balance: number;
  updated_at: string;
}

export interface CreditTransactionRow {
  id: string;
  user_id: string;
  amount: number;
  type:
    | "subscription_grant"
    | "credit_purchase"
    | "generation_reservation"
    | "generation_refund"
    | "admin_adjustment";
  description: string | null;
  reference_id: string | null;
  idempotency_key: string | null;
  created_at: string;
}

export interface StudioRow {
  id: string;
  slug: StudioSlug;
  name: string;
  description: string | null;
  config: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectRow {
  id: string;
  user_id: string;
  studio_id: string | null;
  studio_slug: StudioSlug | null;
  title: string;
  prompt: string;
  status: ProjectStatus;
  settings: Partial<OutputSettings>;
  created_at: string;
  updated_at: string;
}

export interface GenerationJobRow {
  id: string;
  user_id: string;
  project_id: string;
  status: JobStatus;
  stage: string | null;
  progress: number;
  estimated_credits: number | null;
  actual_credits: number | null;
  error_message: string | null;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface SupportTicketRow {
  id: string;
  user_id: string;
  project_id: string | null;
  subject: string;
  body: string;
  priority: "low" | "normal" | "high" | "urgent";
  status: "open" | "in_progress" | "resolved" | "closed";
  created_at: string;
  updated_at: string;
}

export interface ReferenceAssetRow {
  id: string;
  project_id: string;
  user_id: string;
  source_type: "upload" | "url";
  original_url: string | null;
  storage_key: string | null;
  mime_type: string | null;
  file_size: number | null;
  metadata: Record<string, unknown>;
  processing_status: "pending" | "processing" | "ready" | "failed" | "rejected";
  rights_confirmed: boolean;
  rights_confirmed_at: string | null;
  url_policy_status: "rejected_unsafe" | "requires_upload" | "permitted_direct" | null;
  thumbnail_storage_key: string | null;
  duration_seconds: number | null;
  frame_storage_keys: string[];
  created_at: string;
}

export function isAdminRole(role: UserRole | null | undefined): boolean {
  return role === "admin" || role === "super_admin";
}

export * from "./platform-schema";
