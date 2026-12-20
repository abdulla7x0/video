import { AdminModuleView } from "@/components/admin/admin-module-view";

export default function AdminStoragePage() {
  return (
    <AdminModuleView
      title="Storage"
      description="Monitor private Cloudflare R2 bucket consumption, retention policies, and cleanup jobs."
      columns={["Bucket / Prefix", "Asset Type", "Object Count", "Size", "Retention Policy"]}
      capabilities={["Usage tracking", "Retention cleanup", "Orphaned asset scan"]}
      emptyMessage="Cloudflare R2 storage telemetry connects in Phase 4 & 10."
    />
  );
}
