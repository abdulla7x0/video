/**
 * Canonical table names matching the production PostgreSQL schema.
 * Actual Supabase client wiring, migrations, and RLS policies are implemented in Phase 3.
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
