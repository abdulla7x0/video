import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminProvidersPage() {
  return (
    <AdminModuleView
      title="AI Providers"
      description="Enable/disable providers, configure fallback routing, and monitor health. API keys remain server-side only."
      columns={["Provider", "Capability", "Status", "Default Model", "Fallback", "Health"]}
      capabilities={["Enable / disable", "Routing rules", "Fallback config", "Health checks"]}
      emptyMessage="Provider adapters connect in Phases 5–6."
    />
  );
}
