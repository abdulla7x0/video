import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminSettingsPage() {
  return (
    <AdminModuleView
      title="System Settings"
      description="Configure global rate limits, per-user spending budgets, upload limits, and feature flags."
      columns={["Setting Key", "Scope", "Value", "Updated By", "Updated At"]}
      capabilities={["Generation limits", "Per-user budgets", "Feature flags", "Maintenance mode"]}
      emptyMessage="No persisted system settings configured yet."
    />
  );
}
