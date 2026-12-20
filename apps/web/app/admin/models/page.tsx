import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminModelsPage() {
  return (
    <AdminModuleView
      title="Models"
      description="Manage the VideoModelCapabilities registry, duration limits, resolutions, and cost estimates."
      columns={["Model ID", "Provider", "Ratios", "Resolutions", "Max Sec", "Est. Cost/s"]}
      capabilities={["Capability registry", "Cost estimates", "Disable unhealthy endpoint"]}
      emptyMessage="Live model capability registry populates in Phase 6."
    />
  );
}
